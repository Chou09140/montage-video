# Compose une vidéo avec le moteur d'animation (composition Remotion « Signature »).
#
# Usage :
#   ~/studio-outils/python/bin/python -I composer.py <effets.json> --images   (images fixes de chaque animation)
#   ~/studio-outils/python/bin/python -I composer.py <effets.json> --rendu <sortie.mp4> [--apercu]
#   (--apercu : version rapide 540 x 960 pour les retouches ; la belle version seulement une fois validée)
#
# Ce qu'il fait avant Remotion :
# - fusionne le style du skill mon-style de la cliente avec la surcharge "style" de effets.json ;
# - copie la vidéo dans remotion/public/ si besoin ;
# - si effets.json contient "texte" (ce qui est dit, mot pour mot) et pas de "mots" : cale chaque mot sur la voix
#   par alignement forcé. Dans le texte, [mot] = mot-clé, _mot_ = trait d'accent sous le mot ;
# - musique facultative : la règle N dB sous la voix (style.musique.sousLaVoixDb) et la fait baisser quand on parle.
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import chemins  # noqa: E402
import derush  # noqa: E402  (normalize, mms_align, lecture audio)

REMOTION = chemins.REMOTION
PUBLIC = chemins.PUBLIC
FPS = 30


def fusion(base, over):
    if not isinstance(over, dict):
        return base if over is None else over
    base = base if isinstance(base, dict) else {}  # ex. un son à null dans le style, remplacé par un fichier
    out = dict(base)
    for k, v in over.items():
        out[k] = fusion(base.get(k), v)
    return out


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-vn", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r[r.rfind("Summary"):])[0])


def video_lisible(chemin):
    """Vrai si le fichier contient bien une piste vidéo (un fichier interrompu en cours d'écriture ne l'est pas)."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", chemin], capture_output=True, text=True)
    return r.returncode == 0 and "video" in r.stdout


def preparer_video(effets, travail):
    src = effets["video"]
    if os.path.exists(os.path.join(PUBLIC, src)) and video_lisible(os.path.join(PUBLIC, src)):
        return os.path.join(PUBLIC, src)
    if src.startswith("montages/") and os.path.exists(os.path.join(travail, "derush.mov")):
        # vidéo de travail manquante ou abîmée (ex. écriture interrompue) : on la refait à partir du dérush du dossier
        dest = os.path.join(PUBLIC, src)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(travail, "derush.mov"), "-t", str(effets["duree"]),
                        "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "aac", "-b:a", "320k", dest], check=True)
        return dest
    chemin = src if os.path.isabs(src) else os.path.join(travail, src)
    # nom unique : dossier de travail + fichier (deux projets ne s'écrasent jamais)
    nom = re.sub(r"[^\w-]+", "_", f"{os.path.basename(travail)}-{os.path.splitext(os.path.basename(chemin))[0]}") + ".mp4"
    dest = os.path.join(PUBLIC, "montages", nom)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if os.path.exists(dest) and video_lisible(dest):  # déjà préparée lors d'un passage précédent
        effets["video"] = f"montages/{nom}"
        return dest
    debut = ["-ss", str(effets["debut"])] if effets.get("debut") else []
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *debut, "-i", chemin, "-t", str(effets["duree"]), "-c:v", "libx264",
                    "-crf", "14", "-preset", "fast", "-c:a", "aac", "-b:a", "320k", dest], check=True)
    effets["video"] = f"montages/{nom}"
    return dest


UNITES = "zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf".split()
DIZAINES = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante", 8: "quatre-vingt"}


def en_lettres(n):
    """Nombre entier -> lettres (français), pour l'alignement sur la voix."""
    if n < 20:
        return UNITES[n]
    if n < 100:
        d, u = divmod(n, 10)
        if d in (7, 9):
            return f"{DIZAINES[d - 1]} {UNITES[10 + u]}"
        return DIZAINES[d] + ("" if u == 0 else (" et un" if u == 1 and d != 8 else f" {UNITES[u]}"))
    if n < 1000:
        c, r_ = divmod(n, 100)
        return ("cent" if c == 1 else f"{UNITES[c]} cent") + ("" if r_ == 0 else f" {en_lettres(r_)}")
    m, r_ = divmod(n, 1000)
    return ("mille" if m == 1 else f"{en_lettres(m)} mille") + ("" if r_ == 0 else f" {en_lettres(r_)}")


def jetons_dits(mot):
    """Ce qui est prononcé pour un mot affiché : « 22h01 » -> vingt deux heures un, « 8h » -> huit heures."""
    m = re.fullmatch(r"(\d{1,2})h(\d{2})?", mot)
    if m:
        dit = f"{en_lettres(int(m.group(1)))} heures" + (f" {en_lettres(int(m.group(2)))}" if m.group(2) and int(m.group(2)) else "")
        return derush.normalize(dit)
    if re.fullmatch(r"\d+", mot):
        return derush.normalize(en_lettres(int(mot)))
    return derush.normalize(mot)


def caler_mots(effets, video, travail):
    """Texte -> mots horodatés au centième, avec mots-clés [..] et traits _.._."""
    wav = os.path.join(travail, "voix16k.wav")
    derush.extract_wav(video, wav)
    affiches = effets["texte"].split()
    jetons, appartenance = [], []
    for i, mot in enumerate(affiches):
        for j in jetons_dits(re.sub(r"[.,;:!?…«»\"\[\]_]", "", mot)):
            jetons.append(j)
            appartenance.append(i)
    alignes = derush.mms_align(wav, jetons)
    mots = []
    for i, mot in enumerate(affiches):
        parts = [a for a, k in zip(alignes, appartenance) if k == i]
        if not parts:
            continue
        cle, trait = mot.startswith("[") and mot.rstrip(".,!?;:").endswith("]"), mot.startswith("_")
        # sous-titres sans ponctuation ; l'apostrophe et le trait d'union restent
        propre = re.sub(r"[.,;:!?…«»\"]", "", mot.replace("[", "").replace("]", "").replace("_", ""))
        mots.append({"text": propre, "start": round(parts[0]["start"], 3), "end": round(parts[-1]["end"], 3),
                     **({"motCle": True} if cle else {}), **({"souligne": True} if trait else {})})
    effets["mots"] = mots


def resoudre_temps(noeud, mots, cle=None):
    """Remplace "@mot", "@mot#2", "@mot+0.3", "@mot:fin" par le temps du mot (début, ou fin pour les clés "end")."""
    if isinstance(noeud, dict):
        for k, v in noeud.items():
            noeud[k] = resoudre_temps(v, mots, k) if k != "mots" else v
        return noeud
    if isinstance(noeud, list):
        return [resoudre_temps(v, mots, cle) for v in noeud]
    if not (isinstance(noeud, str) and noeud.startswith("@") and cle in ("start", "end", "at")):
        return noeud
    m = re.fullmatch(r"@(.+?)(?:#(\d+))?(:fin|:debut)?([+-][\d.]+)?", noeud)
    cible, rang, bord, decalage = derush.normalize(m.group(1)), int(m.group(2) or 1), m.group(3), float(m.group(4) or 0)
    trouves = [w for w in mots if derush.normalize(w["text"]) == cible]
    if len(trouves) < rang:
        raise SystemExit(f"Temps {noeud!r} : mot introuvable dans le texte calé.")
    w = trouves[rang - 1]
    fin = bord == ":fin" or (bord is None and cle == "end")
    return round((w["end"] if fin else w["start"]) + decalage, 3)


def preparer_musique(effets, style, video):
    m = style["musique"]
    if not (m.get("active") and effets.get("musique")):
        return None
    src = effets["musique"]
    chemin = src if os.path.isabs(src) or os.path.exists(src) else os.path.join(PUBLIC, src)
    dest_rel = f"musique/{os.path.basename(chemin)}"
    os.makedirs(os.path.join(PUBLIC, "musique"), exist_ok=True)
    if os.path.abspath(chemin) != os.path.abspath(os.path.join(PUBLIC, dest_rel)):
        shutil.copy(chemin, os.path.join(PUBLIC, dest_rel))
    # niveau de base : N dB sous la voix (mesures en LUFS)
    base_db = lufs(video) - m["sousLaVoixDb"] - lufs(chemin)
    # voix active image par image (seuil calibré sur le fichier, comme le dérush)
    wav = video + ".16k.wav"
    derush.extract_wav(video, wav)
    sil = derush.Silence(derush.envelope_db(derush.read_wav(wav)))
    os.remove(wav)
    parle = ~sil.calm
    n = int(round(effets["duree"] * FPS))
    actif = np.array([parle[int(f / FPS / derush.HOP): int((f + 1) / FPS / derush.HOP)].any() for f in range(n)])
    # baisse quand on parle : attaque 0,15 s, relâche 0,5 s (lissage à un pôle)
    cible = np.where(actif, base_db - m["baisseQuandJeParleDb"], base_db)
    g, out = cible[0], []
    for c in cible:
        k = 1 / (0.15 * FPS) if c < g else 1 / (0.5 * FPS)
        g += (c - g) * k
        out.append(round(10 ** (g / 20), 5))
    print(f"Musique : {base_db:+.1f} dB (20 dB sous la voix), {m['baisseQuandJeParleDb']} dB de plus quand tu parles")
    return {"src": dest_rel, "gains": out}


def caler_retraits(effets, video):
    """Mots supprimés dans l'éditeur -> plages retirées explicites, dont chaque bord est recalé dans le
    silence le plus proche (seuil calibré sur le fichier) et sur une image. Même découpage que retraits.ts."""
    mots = effets.get("mots", [])
    if not any(m.get("supprime") for m in mots):
        return effets
    plages = [dict(p) for p in effets.get("retraits", [])]
    for i, m in enumerate(mots):
        if m.get("supprime"):
            avant, apres = (mots[i - 1] if i else None), (mots[i + 1] if i + 1 < len(mots) else None)
            plages.append({"start": (avant["end"] + m["start"]) / 2 if avant else max(0, m["start"] - 0.08),
                           "end": (m["end"] + apres["start"]) / 2 if apres else min(effets["duree"], m["end"] + 0.08)})
    wav = video + ".16k.wav"
    derush.extract_wav(video, wav)
    sil = derush.Silence(derush.envelope_db(derush.read_wav(wav)))
    os.remove(wav)
    gardes = [m for m in mots if not m.get("supprime")]
    for p in plages:
        dedans = [m for m in mots if m.get("supprime") and p["start"] <= (m["start"] + m["end"]) / 2 < p["end"]]
        for bord in ("start", "end"):
            # le bord reste dans la pause entre le mot gardé voisin et le mot supprimé :
            # il ne touche jamais un mot gardé, et ne remonte jamais à l'intérieur du mot supprimé
            lo = max([m["end"] for m in gardes if m["end"] <= p[bord] + 0.001] + [0])
            hi = min([m["start"] for m in gardes if m["start"] >= p[bord] - 0.001] + [effets["duree"]])
            if dedans and bord == "start":
                hi = min(hi, min(m["start"] for m in dedans))
            if dedans and bord == "end":
                lo = max(lo, max(m["end"] for m in dedans))
            t = derush.snap(p[bord], lo, hi, sil)
            if t is None:  # pas de silence net : la limite d'image la plus proche, toujours entre lo et hi
                t = min(max(round(p[bord] * FPS) / FPS, np.ceil(lo * FPS) / FPS), np.floor(hi * FPS) / FPS)
            p[bord] = round(t, 4)
    sortie = json.loads(json.dumps(effets))
    sortie["retraits"] = plages
    for m in sortie["mots"]:
        m.pop("supprime", None)
    sortie["mots"] = [m for m in sortie["mots"] if not any(p["start"] <= (m["start"] + m["end"]) / 2 < p["end"] for p in plages)]
    return sortie


def moments_cles(effets, style):
    """Un instant représentatif par animation, pour les images fixes de contrôle."""
    m = []
    if effets.get("accroche"):
        a = effets["accroche"]
        m += [("accroche-ecriture", a["start"] + 0.9), ("accroche-finie", a["end"] - 0.4)]
    for i, g in enumerate(effets.get("titres", [])):
        m += [(f"grand-titre-{i+1}-entree", g["start"] + 0.12), (f"grand-titre-{i+1}", (g["start"] + g["end"]) / 2)]
    for i, c in enumerate(effets.get("icones", [])):
        m += [(f"icone-{i+1}-{c['icone']}", c["start"] + 0.3)]
    for i, c in enumerate(effets.get("chiffres", [])):
        m += [(f"chiffre-{i+1}-defile", c["start"] + 0.5), (f"chiffre-{i+1}-final", c["end"] - 0.3)]
    for i, c in enumerate(effets.get("cartes", [])):
        n = f"carte-{i+1}-{c['type']}"
        m += [(f"{n}-reduction", c["start"] + 0.25), (f"{n}-milieu", (c["start"] + c["end"]) / 2), (f"{n}-fin", c["end"] - 0.5)]
    for i, z in enumerate(effets.get("zooms", [])):
        m += [(f"zoom-{i+1}-flou", z["start"] + 0.15), (f"zoom-{i+1}", (z["start"] + z["end"]) / 2)]
    for i, tr in enumerate(effets.get("transitions", [])):
        m += [(f"transition-{i+1}-{tr['type']}", tr["at"] - 0.08)]
    if effets.get("fin"):
        m += [("carte-fin", effets["fin"]["start"] + 0.8)]
    for i, mot in enumerate([w for w in effets.get("mots", []) if w.get("motCle")][:3]):
        m += [(f"sous-titres-{i+1}-{derush.normalize(mot['text'])[0]}", mot["start"] + 0.12)]
    return [(n, min(effets["duree"] - 1 / FPS, max(0, t))) for n, t in m]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("effets")
    p.add_argument("--images", action="store_true")
    p.add_argument("--preparer", action="store_true", help="prépare seulement props_signature.json (pour l'éditeur)")
    p.add_argument("--rendu")
    p.add_argument("--apercu", action="store_true",
                   help="avec --rendu : version rapide pour les retouches (540 x 960, qualité réduite, environ 2 fois plus rapide)")
    p.add_argument("--style", help="style.json (par défaut : celui du skill mon-style du studio)")
    a = p.parse_args()

    travail = os.path.dirname(os.path.abspath(a.effets))
    a.style = a.style or chemins.style_du_projet(chemins.trouver_projet(travail))
    effets = json.load(open(a.effets, encoding="utf-8"))
    style_base = json.load(open(a.style, encoding="utf-8"))
    style = fusion(style_base, effets.get("style"))

    if "coupes" not in effets and os.path.basename(effets["video"]) == "derush.mov" and os.path.exists(os.path.join(travail, "coupes.json")):
        # raccords du dérush (temps dans la vidéo coupée) : la caméra se recadre à chacun
        t, raccords = 0.0, []
        for debut, fin in json.load(open(os.path.join(travail, "coupes.json")))[:-1]:
            t += fin - debut
            raccords.append(round(t, 3))
        effets["coupes"] = raccords
    video = preparer_video(effets, travail)
    if effets.get("texte") and not effets.get("mots"):
        caler_mots(effets, video, travail)
    effets.setdefault("mots", [])
    resoudre_temps(effets, effets["mots"])
    musique = preparer_musique(effets, style, video)

    props = os.path.join(travail, "props_signature.json")
    json.dump({"style": style_base, "effets": effets, "musique": musique}, open(props, "w", encoding="utf-8"), ensure_ascii=False)

    if a.images:
        dossier = os.path.join(travail, "images")
        os.makedirs(dossier, exist_ok=True)
        moments = moments_cles(effets, style)
        json.dump([[n, round(t * FPS)] for n, t in moments], open(os.path.join(dossier, "liste.json"), "w"))
        subprocess.run([chemins.commande("node"), os.path.join(REMOTION, "scripts", "images_fixes.mjs"), props, dossier], cwd=REMOTION, check=True)
    if a.rendu:
        props_rendu = os.path.join(travail, "props_rendu.json")
        json.dump({"style": style_base, "effets": caler_retraits(effets, video), "musique": musique},
                  open(props_rendu, "w", encoding="utf-8"), ensure_ascii=False)
        subprocess.run([chemins.commande("npx"), "remotion", "render", "src/index.ts", "Signature", os.path.abspath(a.rendu),
                        f"--props={props_rendu}", "--timeout=120000", "--log=error",
                        *(["--scale=0.5", "--crf=28", "--jpeg-quality=70"] if a.apercu else [])], cwd=REMOTION, check=True)
        print(f"Vidéo : {os.path.abspath(a.rendu)}")


if __name__ == "__main__":
    main()
