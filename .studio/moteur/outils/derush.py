# Dérush automatique des vidéos face caméra.
#
# Usage :
#   ~/studio-outils/python/bin/python -I derush.py <vidéo> [--script <script.txt>] [--travail <dossier>]
#                                                  [--moteur auto|scribe|whisper] [--sans-montage]
#
# 1. Transcription mot par mot, hésitations comprises : ElevenLabs Scribe (scribe_v1) si une clé est présente
#    (variable ELEVENLABS_API_KEY ou fichier ~/studio-outils/elevenlabs_key.txt) et qu'il reste du crédit,
#    sinon Whisper en local (gratuit), recalé au centième par alignement forcé (MMS).
#    Sans script : on transcrit d'abord (--sans-montage), Claude relit et écrit le script = ce qu'il faut garder.
# 2. Comparaison mot à mot avec le script : un mot en trop est une reprise à couper ; une phrase répétée garde
#    sa DERNIÈRE prise.
# 3. Chaque coupe tombe dans un silence ; le seuil de silence est calibré sur le fichier lui-même.
# 4. Aucun mot gardé n'est touché ; chaque coupe est calée sur une image (30 i/s) pour garder le son synchrone.
# 5. Vérifications : niveau sonore à chaque raccord, puis retranscription de la vidéo coupée comparée mot à mot
#    à l'attendu. Un mot manquant à cause d'une coupe est corrigé et le montage refait avant livraison.
import argparse
import difflib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.request
import uuid

import numpy as np
import scipy.io.wavfile as wavfile

FPS = 30
SR = 16000
HOP = 0.01  # résolution de l'analyse du son : 10 ms
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402  (emplacements des outils, PATH vers ffmpeg et whisper-cli)

WHISPER_MODEL = chemins.MODELE_WHISPER
# Le début « Euh, alors… » apprend à Whisper à garder les hésitations ; les mots de la cliente sont ajoutés
# à partir de son style (clé "motsABienEcrire" : prénom, marque, noms d'outils).
WHISPER_PROMPT = "Euh, alors, euh… hum, bon. Reels, Instagram."
KEY_FILE = chemins.CLE_ELEVENLABS
ASSEMBLER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assembler.py")


def prompt_whisper(projet=None):
    try:
        style = json.load(open(chemins.style_du_projet(projet or chemins.trouver_projet()), encoding="utf-8"))
        mots = style.get("motsABienEcrire") or []
    except (SystemExit, OSError, ValueError):
        mots = []
    return WHISPER_PROMPT + (" " + ", ".join(mots) + "." if mots else "")

PAUSE_MAX = 0.35  # une pause plus longue entre deux mots gardés est resserrée
PAUSE_PAD = 0.10  # ce qu'on garde de silence de chaque côté d'une pause resserrée
CUT_PAD = 0.05  # marge de silence gardée contre un mot, de chaque côté d'une coupe


# ---------------------------------------------------------------- outils de base

def normalize(text):
    """Minuscules sans accents, découpé en mots (lettres et apostrophe seulement)."""
    text = unicodedata.normalize("NFD", text.lower().replace("’", "'"))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return [t.strip("'") for t in re.split(r"[^a-z']+", text) if t.strip("'")]


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)


def extract_wav(src, dst):
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-map", "0:a:0", "-ac", "1", "-ar", str(SR), dst])


def read_wav(path):
    sr, a = wavfile.read(path)
    a = a.astype(np.float32) / (32768.0 if a.dtype == np.int16 else 1.0)
    return a if a.ndim == 1 else a.mean(axis=1)


def envelope_db(audio):
    """Niveau en dB par tranche de 10 ms, lissé sur 30 ms."""
    h = int(SR * HOP)
    n = len(audio) // h
    power = (audio[: n * h].reshape(n, h) ** 2).mean(axis=1)
    power = np.convolve(power, np.ones(3) / 3, mode="same")
    return 10 * np.log10(power + 1e-12)


# ---------------------------------------------------------------- 1. transcription

def elevenlabs_key():
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key and os.path.exists(KEY_FILE):
        key = open(KEY_FILE, encoding="utf-8").read().strip()
    return key or None


def elevenlabs_credit(key):
    """Renvoie (crédit restant, None) ou (None, raison de l'échec)."""
    req = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            sub = json.load(r)
    except urllib.error.HTTPError as e:
        return None, f"clé refusée par ElevenLabs (erreur {e.code})"
    except Exception as e:  # réseau absent, etc.
        return None, f"ElevenLabs injoignable ({e.__class__.__name__})"
    return sub.get("character_limit", 0) - sub.get("character_count", 0), None


def transcribe_scribe(wav, key):
    """ElevenLabs Scribe v1, mot par mot, verbatim (hésitations gardées)."""
    boundary = uuid.uuid4().hex
    fields = {"model_id": "scribe_v1", "language_code": "fra", "timestamps_granularity": "word",
              "tag_audio_events": "false", "diarize": "false"}
    body = b""
    for k, v in fields.items():
        body += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += (f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\n'
             f"Content-Type: audio/wav\r\n\r\n").encode() + open(wav, "rb").read() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=body, method="POST",
                                 headers={"xi-api-key": key, "Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(req, timeout=600) as r:
        data = json.load(r)
    words = []
    for w in data.get("words", []):
        if w.get("type") != "word":
            continue
        for tok in normalize(w["text"]):  # "vidéo-là" -> deux mots qui partagent le même horodatage
            words.append({"w": tok, "start": float(w["start"]), "end": float(w["end"])})
    return words


_mms = None


def mms_align(wav, tokens):
    """Alignement forcé : début et fin de chaque mot au centième (modèle MMS de torchaudio)."""
    global _mms
    import torch
    import torchaudio
    bundle = torchaudio.pipelines.MMS_FA
    if _mms is None:
        _mms = bundle.get_model(with_star=False)
    waveform = torch.from_numpy(read_wav(wav)).unsqueeze(0)
    with torch.inference_mode():
        emission, _ = _mms(waveform)
    spans = bundle.get_aligner()(emission[0], bundle.get_tokenizer()(tokens))
    sec = waveform.size(1) / emission.size(1) / bundle.sample_rate
    return [{"w": t, "start": s[0].start * sec, "end": s[-1].end * sec} for t, s in zip(tokens, spans)]


def transcribe_whisper(wav, tmp_prefix):
    entree, sortie = wav, tmp_prefix
    if chemins.WINDOWS and not (wav + tmp_prefix).isascii():
        # whisper-cli sous Windows ne sait pas ouvrir un chemin accentué (« Création de contenu ») : copie à côté
        tmp = os.path.join(tempfile.gettempdir() if tempfile.gettempdir().isascii() else os.environ.get("SystemDrive", "C:") + os.sep,
                           "studio-whisper-" + uuid.uuid4().hex[:8])
        os.makedirs(tmp, exist_ok=True)
        entree, sortie = os.path.join(tmp, "voix.wav"), os.path.join(tmp, "transcription")
        shutil.copyfile(wav, entree)
    run(["whisper-cli", "-m", WHISPER_MODEL, "-l", "fr", "-f", entree, "--prompt", prompt_whisper(),
         "-oj", "-of", sortie, "-np"])
    if sortie != tmp_prefix:
        shutil.copyfile(sortie + ".json", tmp_prefix + ".json")
        shutil.rmtree(os.path.dirname(sortie), ignore_errors=True)
    data = json.load(open(tmp_prefix + ".json", encoding="utf-8"))
    text = " ".join(s["text"] for s in data["transcription"])
    text = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", text)  # retire les [Musique], (rires)…
    tokens = normalize(text)
    return mms_align(wav, tokens) if tokens else []


def transcribe(wav, engine, tmp_prefix, log):
    """Transcrit avec Scribe si possible, sinon Whisper. Renvoie (mots, nom du moteur utilisé)."""
    if engine in ("auto", "scribe"):
        key = elevenlabs_key()
        if not key:
            reason = "aucune clé ElevenLabs trouvée"
        else:
            credit, reason = elevenlabs_credit(key)
            if credit is not None and credit <= 0:
                reason = "plus de crédit ElevenLabs"
            elif credit is not None:
                try:
                    return transcribe_scribe(wav, key), "ElevenLabs Scribe (scribe_v1)"
                except Exception as e:
                    reason = f"échec de Scribe ({e.__class__.__name__})"
        log(f"Scribe non utilisé : {reason} -> Whisper en local.")
    return transcribe_whisper(wav, tmp_prefix), "Whisper en local (large-v3-turbo) + alignement MMS"


# ---------------------------------------------------------------- 2. comparaison au script

def similarity(a, b):
    return 1.0 if a == b else difflib.SequenceMatcher(None, a, b).ratio()


def align_to_script(script, spoken):
    """Choisit les mots prononcés à garder pour suivre le script.

    Programmation dynamique sur (mot du script, mot prononcé, état « on garde » / « on coupe ») :
    - garder un mot prononcé qui correspond au mot du script : coût 0 (ou faible si mal reconnu) ;
    - couper un mot prononcé (en trop) : coût faible, + 0,6 pour OUVRIR une coupe (évite de recoudre
      une phrase à partir de morceaux de plusieurs prises) ;
    - mot du script jamais prononcé : coût 2 (signalé).
    Couper un mot coûte un tout petit peu plus cher quand il est tardif : à égalité, on coupe les premières
    prises et on garde la DERNIÈRE.
    """
    n, m = len(script), len(spoken)
    INF = float("inf")
    cost = np.full((n + 1, m + 1, 2), INF)
    back = np.zeros((n + 1, m + 1, 2, 3), dtype=np.int32)  # (i, j, état) précédents
    cost[0, 0, 1] = 0.0  # au départ on est « en coupe » : rien avant le premier mot gardé
    for i in range(n + 1):
        for j in range(m + 1):
            for s in (0, 1):
                c = cost[i, j, s]
                if c == INF:
                    continue
                if i < n and j < m:  # garder spoken[j] pour script[i]
                    sim = similarity(script[i], spoken[j]["w"])
                    if sim >= 0.6:
                        nc = c + (1 - sim) * 1.5
                        if nc < cost[i + 1, j + 1, 0]:
                            cost[i + 1, j + 1, 0] = nc
                            back[i + 1, j + 1, 0] = (i, j, s)
                if j < m:  # couper spoken[j]
                    nc = c + 0.05 + 1e-4 * j + (0.6 if s == 0 else 0.0)
                    if nc < cost[i, j + 1, 1]:
                        cost[i, j + 1, 1] = nc
                        back[i, j + 1, 1] = (i, j, s)
                if i < n:  # mot du script absent
                    nc = c + 2.0
                    if nc < cost[i + 1, j, s]:
                        cost[i + 1, j, s] = nc
                        back[i + 1, j, s] = (i, j, s)
    s = int(np.argmin(cost[n, m]))
    i, j = n, m
    keep, missing, substituted = set(), [], []
    while (i, j) != (0, 0):
        pi, pj, ps = back[i, j, s]
        if pi == i - 1 and pj == j - 1 and s == 0:
            keep.add(pj)
            if script[pi] != spoken[pj]["w"]:
                substituted.append((script[pi], spoken[pj]["w"], spoken[pj]["start"]))
        elif pi == i - 1 and pj == j:
            missing.append(script[pi])
        i, j, s = int(pi), int(pj), int(ps)
    return sorted(keep), missing[::-1], substituted[::-1]


# ---------------------------------------------------------------- 3 et 4. coupes dans les silences

class Silence:
    def __init__(self, db):
        self.db = db
        self.floor = float(np.percentile(db, 10))
        self.speech = float(np.percentile(db, 90))
        # seuil calibré sur ce fichier : au-dessus du bruit de fond, bien en dessous de la voix
        self.threshold = self.floor + max(6.0, 0.30 * (self.speech - self.floor))
        self.silent = db < self.threshold
        # pour repérer les plages de silence, un petit bruit de moins de 80 ms (clic, bruit de la pièce)
        # ne casse pas le silence : un mot, même doux, dure plus longtemps
        self.calm = self.silent.copy()
        k, n = 0, len(self.calm)
        while k < n:
            if not self.calm[k]:
                k0 = k
                while k < n and not self.calm[k]:
                    k += 1
                if k - k0 < 8 and k0 > 0 and k < n:
                    self.calm[k0:k] = True
            k += 1

    def is_silent(self, t, half=0.015):
        a, b = max(0, int((t - half) / HOP)), min(len(self.silent), int((t + half) / HOP) + 1)
        return a < b and bool(self.silent[a:b].all())

    def level(self, t, half=0.02):
        a, b = max(0, int((t - half) / HOP)), min(len(self.db), int((t + half) / HOP) + 1)
        return float(self.db[a:b].max()) if a < b else -120.0

    def runs(self, t0, t1, min_len=0.06):
        """Plages de silence comprises dans [t0, t1]."""
        a, b = max(0, int(np.ceil(t0 / HOP))), min(len(self.calm), int(t1 / HOP))
        out, start = [], None
        for k in range(a, b):
            if self.calm[k] and start is None:
                start = k
            if (not self.calm[k] or k == b - 1) and start is not None:
                end = k + 1 if self.calm[k] else k
                if (end - start) * HOP >= min_len:
                    out.append((start * HOP, end * HOP))
                start = None
        return out


def snap(t, lo, hi, sil):
    """Ramène t sur une limite d'image (1/30 s) comprise dans [lo, hi] et dans le silence."""
    k0 = round(t * FPS)
    for d in sorted(range(-4, 5), key=abs):
        f = (k0 + d) / FPS
        if lo <= f <= hi and sil.is_silent(f):
            return f
    return None


def plan_cut(a_end, b_start, sil, tighten=False):
    """Coupe entre la fin du mot A et le début du mot B. Renvoie (début, fin, avertissement)."""
    runs = sil.runs(a_end, b_start)
    if not runs:
        return None, None, "aucun silence entre les deux mots"
    first, last = runs[0], runs[-1]
    if tighten:
        if len(runs) != 1 and last[0] - first[1] > 0.05:
            return None, None, None  # il y a du son dans la pause : on n'y touche pas
        x = max(first[0] + min(CUT_PAD, (first[1] - first[0]) / 2), a_end + PAUSE_PAD)
        y = min(last[1] - min(CUT_PAD, (last[1] - last[0]) / 2), b_start - PAUSE_PAD)
    else:
        x = first[0] + min(CUT_PAD, (first[1] - first[0]) / 2)
        y = last[1] - min(CUT_PAD, (last[1] - last[0]) / 2)
    sx, sy = snap(x, first[0], first[1], sil), snap(y, last[0], last[1], sil)
    if sx is None or sy is None or sy - sx < 1 / FPS:
        return None, None, None if tighten else "silence trop court pour y caler une image"
    return sx, sy, None


def plan(spoken, keep, sil, duration, protected=()):
    """Liste des moments à couper (début, fin) et avertissements."""
    cuts, warnings = [], []
    kept = [spoken[k] for k in keep]
    guard = [(w["start"] - 0.02, w["end"] + 0.02) for w in kept] + list(protected)

    # avant le premier mot gardé et après le dernier
    if kept:
        runs = sil.runs(0, kept[0]["start"])
        if runs:
            y = snap(runs[-1][1] - min(CUT_PAD, (runs[-1][1] - runs[-1][0]) / 2), runs[-1][0], runs[-1][1], sil)
            if y and y > 0:
                cuts.append((0.0, y))
        runs = sil.runs(kept[-1]["end"], duration)
        if runs:
            x = snap(runs[0][0] + min(CUT_PAD, (runs[0][1] - runs[0][0]) / 2), runs[0][0], runs[0][1], sil)
            end = np.floor(duration * FPS) / FPS
            if x and end - x >= 1 / FPS:
                cuts.append((x, end))

    for k1, k2 in zip(keep, keep[1:]):
        a, b = spoken[k1], spoken[k2]
        if k2 == k1 + 1:  # mots consécutifs : on resserre seulement une longue pause
            if b["start"] - a["end"] > PAUSE_MAX:
                x, y, _ = plan_cut(a["end"], b["start"], sil, tighten=True)
                if x is not None:
                    cuts.append((x, y))
            continue
        x, y, warn = plan_cut(a["end"], b["start"], sil)
        if x is None:
            warnings.append(f"Reprise non coupée entre « {a['w']} » ({a['end']:.2f} s) et « {b['w']} » "
                            f"({b['start']:.2f} s) : {warn}. À vérifier à la main.")
            continue
        cuts.append((x, y))

    # sécurité : aucune coupe ne touche un mot gardé ou un passage protégé
    safe = []
    for x, y in sorted(cuts):
        if any(x < g1 and y > g0 for g0, g1 in guard):
            warnings.append(f"Coupe {x:.2f}-{y:.2f} s annulée : elle touchait un mot à garder.")
            continue
        safe.append((x, y))
    return safe, warnings


def segments_from_cuts(cuts, duration):
    segs, t = [], 0.0
    end = np.floor(duration * FPS) / FPS
    for x, y in cuts:
        if x - t >= 1 / FPS:
            segs.append((t, x))
        t = max(t, y)
    if end - t >= 1 / FPS:
        segs.append((t, end))
    return [(round(a, 4), round(b, 4)) for a, b in segs]


def unexplained_sound(cuts, spoken, keep, sil):
    """Sons retirés qui ne sont pas des mots coupés (un mot très doux mal transcrit, par exemple)."""
    cut_words = [(w["start"] - 0.05, w["end"] + 0.05) for i, w in enumerate(spoken) if i not in set(keep)]
    alerts = []
    for x, y in cuts:
        k = int(np.ceil(x / HOP))
        while k < int(y / HOP):
            if not sil.silent[k]:
                k0 = k
                while k < int(y / HOP) and not sil.silent[k]:
                    k += 1
                t0, t1 = k0 * HOP, k * HOP
                frames = np.arange(t0, t1, HOP)
                covered = np.mean([any(c0 <= f <= c1 for c0, c1 in cut_words) for f in frames]) >= 0.9
                if t1 - t0 >= 0.12 and not covered:
                    alerts.append((t0, t1))
            k += 1
    return alerts


# ---------------------------------------------------------------- 5. vérifications

def check_joins(segs, cut_wav, sil):
    """Niveau sonore au raccord, dans la vidéo coupée (avant réglage du volume)."""
    db = envelope_db(read_wav(cut_wav))
    out_sil = Silence(db)
    out_sil.threshold = sil.threshold  # même gain que l'original : même seuil
    out_sil.silent = db < sil.threshold
    rows, t = [], 0.0
    for (a, b), (c, d) in zip(segs, segs[1:]):
        t += b - a
        lvl = out_sil.level(t, 0.02)
        rows.append({"raccord": round(t, 3), "source": f"{b:.2f} -> {c:.2f}", "niveau_db": round(lvl, 1),
                     "ok": lvl < sil.threshold + 3 and sil.is_silent(b) and sil.is_silent(c)})
    return rows


def compare_words(expected, got):
    sm = difflib.SequenceMatcher(None, [w["w"] for w in expected], [w["w"] for w in got], autojunk=False)
    missing, extra = [], []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag in ("delete", "replace"):
            missing += expected[i1:i2]
        if tag in ("insert", "replace"):
            extra += got[j1:j2]
    # une variante d'orthographe du même mot (« n'aurai » / « n'aurais ») n'est pas un mot manquant
    for w in list(missing):
        twin = next((e for e in extra if similarity(w["w"], e["w"]) >= 0.8), None)
        if twin:
            missing.remove(w)
            extra.remove(twin)
    return missing, extra


# ---------------------------------------------------------------- programme principal

def main():
    global PAUSE_MAX
    p = argparse.ArgumentParser(description="Dérush automatique")
    p.add_argument("video")
    p.add_argument("--script", help="fichier texte du script prévu (ce qu'il faut garder, mot pour mot)")
    p.add_argument("--travail", help="dossier de travail (par défaut : travail/<nom de la vidéo> dans le studio)")
    p.add_argument("--moteur", default="auto", choices=["auto", "scribe", "whisper"])
    p.add_argument("--pause", type=float, default=PAUSE_MAX,
                   help="une pause plus longue entre deux mots est resserrée (0,35 = serré, 0,6 = naturel)")
    p.add_argument("--sans-montage", action="store_true",
                   help="transcrit seulement (transcription.txt + mots_source.json), sans couper")
    args = p.parse_args()
    PAUSE_MAX = args.pause

    video = os.path.abspath(args.video)
    name = re.sub(r"[^\w-]+", "_", os.path.splitext(os.path.basename(video))[0])
    work = os.path.abspath(args.travail or chemins.dossier(chemins.trouver_projet(video), "travail", name))
    os.makedirs(work, exist_ok=True)
    report = []

    def log(msg=""):
        print(msg)
        report.append(msg)

    log(f"# Dérush de {os.path.basename(video)}\n")
    wav = os.path.join(work, "source16k.wav")
    extract_wav(video, wav)
    duration = len(read_wav(wav)) / SR

    # 1. transcription (réutilisée si la même vidéo a déjà été écoutée avec --sans-montage : Whisper sur une
    #    machine modeste met environ 2 min par minute de voix, inutile de tout réécouter au moment des coupes)
    st = os.stat(video)
    cle = {"video": os.path.basename(video), "taille": st.st_size, "date": int(st.st_mtime), "moteur": args.moteur}
    f_mots, f_cle = os.path.join(work, "mots_source.json"), os.path.join(work, "mots_source.cle.json")
    deja = None
    if os.path.exists(f_mots) and os.path.exists(f_cle):
        try:
            c = json.load(open(f_cle, encoding="utf-8"))
            if {k: c.get(k) for k in cle} == cle:
                deja = json.load(open(f_mots, encoding="utf-8")), c.get("engine", "transcription déjà faite")
        except (ValueError, OSError):
            deja = None
    if deja:
        spoken, engine = deja
        log(f"**Transcription : {engine}** (réutilisée, déjà faite pour cette vidéo) ({len(spoken)} mots, {duration:.1f} s de rush)")
    else:
        spoken, engine = transcribe(wav, args.moteur, os.path.join(work, "whisper_source"), log)
        log(f"**Transcription : {engine}** ({len(spoken)} mots, {duration:.1f} s de rush)")
        json.dump(spoken, open(f_mots, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        json.dump({**cle, "engine": engine}, open(f_cle, "w", encoding="utf-8"), ensure_ascii=False)
    if args.sans_montage or not args.script:
        # transcription lisible : une ligne par phrase (pause de plus de 0,6 s), avec le temps dans le rush
        lignes, cur = [], []
        for w in spoken:
            if cur and w["start"] - cur[-1]["end"] > 0.6:
                lignes.append(cur)
                cur = []
            cur.append(w)
        if cur:
            lignes.append(cur)
        texte = "\n".join(f"[{l[0]['start']:6.2f} s] " + " ".join(w["w"] for w in l) for l in lignes)
        open(os.path.join(work, "transcription.txt"), "w", encoding="utf-8").write(texte + "\n")
        print(f"\nTranscription : {os.path.join(work, 'transcription.txt')}")
        if not args.script:
            print("Pas de script : relis la transcription, écris script.txt (ce qu'on garde) puis relance avec --script.")
        return

    # 2. comparaison au script
    script = normalize(open(args.script, encoding="utf-8").read())
    keep, missing, subst = align_to_script(script, spoken)
    log(f"Script : {len(script)} mots. Gardés : {len(keep)}. Coupés (reprises, hésitations) : {len(spoken) - len(keep)}.")
    if missing:
        log(f"⚠️ Mots du script jamais prononcés : {' '.join(missing)}")
    for want, said, t in subst:
        log(f"Mot proche du script gardé : « {said} » à {t:.2f} s (script : « {want} »)")

    # 3. silence calibré
    sil = Silence(envelope_db(read_wav(wav)))
    log(f"\nSilence calibré sur ce fichier : bruit de fond {sil.floor:.1f} dB, voix {sil.speech:.1f} dB "
        f"-> seuil {sil.threshold:.1f} dB")

    protected, attempt = [], 0
    while True:
        attempt += 1
        cuts, warnings = plan(spoken, keep, sil, duration, protected)
        segs = segments_from_cuts(cuts, duration)
        json.dump(segs, open(os.path.join(work, "coupes.json"), "w"))
        for w in warnings:
            log(f"⚠️ {w}")

        run([sys.executable, "-I", ASSEMBLER, work, video])
        cut_wav = os.path.join(work, "coupe_brut16k.wav")
        extract_wav(os.path.join(work, "coupe_brut.mov"), cut_wav)

        # 5a. raccords
        joins = check_joins(segs, cut_wav, sil)
        # 5b. retranscription et comparaison mot à mot
        got, engine2 = transcribe(cut_wav, args.moteur, os.path.join(work, "whisper_coupe"), lambda m: None)
        expected = [spoken[k] for k in keep]
        missing_w, extra_w = compare_words(expected, got)
        lost = [w for w in missing_w if any(x < w["end"] and y > w["start"] for x, y in cuts)]
        if lost and attempt < 3:
            log(f"Correction (essai {attempt}) : {len(lost)} mot(s) touché(s) par une coupe, je rends la place.")
            protected += [(w["start"] - 0.05, w["end"] + 0.05) for w in lost]
            continue
        break

    total = sum(b - a for a, b in segs)
    log(f"\n## Résultat\nDurée : {duration:.1f} s -> {total:.1f} s ({len(segs)} morceaux gardés, "
        f"{len(segs) - 1} raccords)\n")
    log("| # | Gardé dans le rush | Texte |\n|---|---|---|")
    for i, (a, b) in enumerate(segs, 1):
        words = " ".join(w["w"] for w in expected if a <= w["start"] < b)
        log(f"| {i} | {a:.2f} -> {b:.2f} s | {words} |")
    log("\n| # | Coupé dans le rush | Texte retiré |\n|---|---|---|")
    for i, (x, y) in enumerate(cuts, 1):
        words = " ".join(w["w"] for k, w in enumerate(spoken) if k not in set(keep) and x <= w["start"] < y)
        log(f"| {i} | {x:.2f} -> {y:.2f} s | {words or '(silence)'} |")

    log("\n## Vérification 1 : le son à chaque raccord\n")
    log(f"Seuil de silence : {sil.threshold:.1f} dB. Un raccord est bon si le son y est sous le seuil (+3 dB "
        "de tolérance pour le micro-fondu), et si les deux bords de coupe sont dans le silence.\n")
    log("| Raccord (vidéo coupée) | Rush (fin -> reprise) | Niveau max ±20 ms | Résultat |\n|---|---|---|---|")
    for r in joins:
        log(f"| {r['raccord']:.2f} s | {r['source']} s | {r['niveau_db']} dB | {'✅' if r['ok'] else '❌'} |")
    frame_ok = all(abs(v * FPS - round(v * FPS)) < 0.01 for s in segs for v in s)  # temps arrondis à 0,1 ms
    log(f"\nToutes les coupes tombent sur une image (1/30 s) : {'✅' if frame_ok else '❌'}")

    alerts = unexplained_sound(cuts, spoken, keep, sil)
    if alerts:
        for t0, t1 in alerts:
            log(f"⚠️ Son retiré qui n'est pas un mot coupé : {t0:.2f}-{t1:.2f} s dans le rush (à écouter).")
    else:
        log("Aucun son retiré en dehors des mots coupés : ✅")

    log(f"\n## Vérification 2 : retranscription de la vidéo coupée ({engine2})\n")
    log(f"Mots attendus : {len(expected)}. Mots retrouvés : {len(got)}.")
    if not missing_w:
        log("Aucun mot manquant : ✅")
    for w in missing_w:
        cut_hit = any(x < w["end"] and y > w["start"] for x, y in cuts)
        state = ("❌ touché par une coupe" if cut_hit else
                 "présent : son conservé en entier, seulement mal reconnu par la retranscription")
        log(f"- « {w['w']} » ({w['start']:.2f} s dans le rush) : {state}")
    if extra_w:
        log(f"Mots en plus à la retranscription (variantes de reconnaissance) : {' '.join(w['w'] for w in extra_w)}")
    if attempt > 1:
        log(f"Corrections automatiques appliquées : {attempt - 1}")

    shutil.copy(os.path.join(work, "coupe.mov"), os.path.join(work, "derush.mov"))
    open(os.path.join(work, "rapport_derush.md"), "w", encoding="utf-8").write("\n".join(report) + "\n")
    print(f"\nVidéo dérushée : {os.path.join(work, 'derush.mov')}")


if __name__ == "__main__":
    main()
