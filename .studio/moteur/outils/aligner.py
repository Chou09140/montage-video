# Cale un texte sur la voix, au centième de seconde (alignement forcé, modèle MMS de torchaudio) :
# on donne ce qui est dit, mot pour mot, et la vidéo (ou le son) ; il retrouve le début et la fin de chaque mot.
# Sert à vérifier un calage, ou à retrouver où commence une phrase (extraits d'une vidéo longue).
#
# Usage : ~/studio-outils/python/bin/python -I aligner.py <vidéo ou son> <texte.txt> [--sortie mots.json]
import argparse
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import derush  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("media")
p.add_argument("texte")
p.add_argument("--sortie")
a = p.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, "voix16k.wav")
    derush.extract_wav(a.media, wav)
    tokens = derush.normalize(open(a.texte, encoding="utf-8").read())
    mots = derush.mms_align(wav, tokens)

for m in mots:
    print(f"{m['start']:7.2f} - {m['end']:7.2f}  {m['w']}")
if a.sortie:
    json.dump([{"text": m["w"], "start": round(m["start"], 3), "end": round(m["end"], 3)} for m in mots],
              open(a.sortie, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"Mots calés : {a.sortie}")
