#!/usr/bin/env python3
"""
ÉTAPE 1 — Préparation des rushes.

  python prepare.py <dossier_rushes> [--model medium] [--gap 0.45]

- Trouve les vidéos du dossier (triées par nom puis par date).
- Normalise chaque rush en 1080x1920, 30 i/s, H.264 (recadrage centré si horizontal).
- Transcrit en local avec faster-whisper (minutage mot par mot, français).
- Découpe la parole en "clips" (phrases séparées par des pauses) et marque
  automatiquement les hésitations (euh, hum...).
- Écrit dans <dossier_rushes>/montage_travail/ :
    transcript.json   transcription complète (mots + minutages)
    edl.json          liste des clips, chacun avec "keep": true/false  <- à relire par Claude
    clips.txt         version lisible des clips (id, minutage, texte)
"""
import argparse, json, os, re, subprocess, sys
from pathlib import Path

VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".avi", ".mts", ".webm", ".3gp"}
FPS = 30
W, H = 1080, 1920

FILLERS = {"euh", "heu", "euhh", "euuh", "hum", "hmm", "mmh", "mh", "hein", "bah", "beh", "ben"}
# "ben"/"bah" peuvent être volontaires : ils sont marqués mais seulement retirés s'ils sont isolés.
SOFT_FILLERS = {"ben", "bah", "beh", "hein"}

PROMPT = ("Euh, alors, hum, voilà. Bon, euh, je vais vous montrer comment faire. "
          "Instagram, Reels, TikTok, Canva, CapCut, community manager.")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-3000:])
        raise SystemExit(f"Commande échouée : {' '.join(cmd[:6])}...")
    return r.stdout


def probe(path):
    out = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", str(path)])
    return json.loads(out)


def normalize(src, dst):
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
        return
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
          f"fps={FPS},format=yuv420p,setsar=1")
    # iPhone : plusieurs pistes audio/données -> on garde la 1re vidéo et la 1re piste audio
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-map", "0:v:0", "-map", "0:a:0?", "-vf", vf,
         "-c:v", "libx264", "-preset", "fast", "-crf", "17",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
         "-movflags", "+faststart", str(dst)])


def load_model(name):
    from faster_whisper import WhisperModel
    import platform
    compute = "int8"
    try:
        return WhisperModel(name, device="cpu", compute_type=compute)
    except Exception as e:
        # Repli : téléchargement fichier par fichier (évite l'API Hugging Face si elle limite)
        print(f"  (téléchargement direct du modèle {name}…)")
        from huggingface_hub import hf_hub_download
        repo = f"Systran/faster-whisper-{name}"
        path = None
        for f in ["config.json", "tokenizer.json", "vocabulary.txt", "model.bin"]:
            path = hf_hub_download(repo, f)
        return WhisperModel(os.path.dirname(path), device="cpu", compute_type=compute)


def norm_word(w):
    return re.sub(r"[^\wà-ÿ'-]", "", w.lower())


def load_audio(path):
    """Audio 16 kHz mono décodé par FFmpeg (plus robuste que le décodeur interne)."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000",
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def transcribe(model, path):
    segments, info = model.transcribe(
        load_audio(path), language="fr", word_timestamps=True, initial_prompt=PROMPT,
        vad_filter=True, vad_parameters={"min_silence_duration_ms": 300},
        condition_on_previous_text=False, beam_size=5)
    words = []
    for seg in segments:
        for w in seg.words or []:
            t = w.word.strip()
            if not t:
                continue
            # Whisper découpe parfois "c'est" en "C" + "'est" : on recolle
            if words and not w.word.startswith(" ") and (t[0] in "'’-" or words[-1]["w"][-1] in "'’-"):
                words[-1]["w"] += t
                words[-1]["e"] = round(w.end, 3)
                continue
            words.append({"w": t, "s": round(w.start, 3), "e": round(w.end, 3),
                          "p": round(w.probability, 2)})
    return words


def build_clips(words, file_idx, gap):
    """Regroupe les mots en clips : une nouvelle phrase commence après une pause > gap
    ou après une ponctuation forte suivie d'une pause > 0.25s."""
    clips, cur = [], []
    for i, w in enumerate(words):
        if cur:
            pause = w["s"] - cur[-1]["e"]
            strong = cur[-1]["w"][-1:] in ".?!"
            if pause > gap or strong:
                clips.append(cur)
                cur = []
        cur.append(w)
    if cur:
        clips.append(cur)
    out = []
    for c in clips:
        drop = []
        for j, w in enumerate(c):
            n = norm_word(w["w"])
            if n in FILLERS and n not in SOFT_FILLERS:
                drop.append(j)
            elif n in SOFT_FILLERS and len(c) == 1:
                drop.append(j)
        all_fillers = len(drop) == len(c)
        out.append({
            "file": file_idx,
            "start": c[0]["s"], "end": c[-1]["e"],
            "text": " ".join(w["w"] for w in c),
            "words": c,
            "drop_words": drop,
            "keep": not all_fillers,
            "reason": "hésitation" if all_fillers else "",
        })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--model", default=os.environ.get("MONTAGE_WHISPER", "medium"))
    ap.add_argument("--gap", type=float, default=0.45)
    a = ap.parse_args()

    folder = Path(a.folder).expanduser().resolve()
    work = folder / "montage_travail"
    (work / "norm").mkdir(parents=True, exist_ok=True)

    rushes = sorted([p for p in folder.iterdir()
                     if p.suffix.lower() in VIDEO_EXT and not p.name.startswith(".")],
                    key=lambda p: (p.name.lower()))
    if not rushes:
        raise SystemExit(f"Aucune vidéo trouvée dans {folder}")
    print(f"{len(rushes)} rush(es) trouvé(s) :")
    for r in rushes:
        print("  -", r.name)

    print(f"Chargement du modèle Whisper « {a.model} »…")
    model = load_model(a.model)

    files, clips = [], []
    for i, r in enumerate(rushes):
        dst = work / "norm" / f"{i:02d}.mp4"
        print(f"[{i+1}/{len(rushes)}] Normalisation de {r.name}…")
        normalize(r, dst)
        dur = float(probe(dst)["format"]["duration"])
        print(f"[{i+1}/{len(rushes)}] Transcription ({dur:.0f} s)…")
        words = transcribe(model, dst)
        files.append({"index": i, "source": r.name, "norm": f"norm/{i:02d}.mp4",
                      "duration": dur, "words": words})
        clips += build_clips(words, i, a.gap)

    for k, c in enumerate(clips):
        c["id"] = k

    (work / "transcript.json").write_text(json.dumps({"files": files}, ensure_ascii=False, indent=1))
    edl = {"settings": {"pad_before": 0.08, "pad_after": 0.14, "max_pause": 0.2},
           "clips": clips}
    (work / "edl.json").write_text(json.dumps(edl, ensure_ascii=False, indent=1))

    lines = []
    for c in clips:
        flag = "" if c["keep"] else "  [RETIRÉ: " + c["reason"] + "]"
        fill = ""
        if c["drop_words"] and c["keep"]:
            fill = "  (hésitations retirées : " + ", ".join(c["words"][j]["w"] for j in c["drop_words"]) + ")"
        lines.append(f"#{c['id']:03d}  rush {c['file']}  {c['start']:7.2f}-{c['end']:7.2f}  {c['text']}{flag}{fill}")
    (work / "clips.txt").write_text("\n".join(lines))
    print("\n".join(lines))
    print(f"\n✅ Préparation terminée → {work}")


if __name__ == "__main__":
    main()
