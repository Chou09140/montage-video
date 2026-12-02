# Famille de bruitages du studio, tirée de DEUX vrais sons téléchargés par la cliente (dossier Montage/3. Bruitages/ de la cliente) :
# un swoosh doux et un clic net. Tout est dérivé d'eux (vitesse, hauteur, envers, écho),
# pour garder un son naturel et cohérent.
#
# Usage : ~/studio-outils/python/bin/python -I bruitages.py <swoosh> <clic> [--pop <son>] [--scintillement <son>] [--clavier <son>]
#   (les trois derniers sont facultatifs : si elle a trouvé un vrai pop, une étincelle ou un bruit de clavier qu'elle
#    aime, on les prend tels quels ; sinon on les fabrique à partir du clic)
# Sortie : remotion/public/sons/studio/ : whoosh, whoosh_court, montee, impact, scintillement, clic, pop (sons automatiques)
#          + whoosh_lent, swipe, double_clic, frappe (bibliothèque de l'éditeur, à glisser dans la frise)
# et pics.json : le moment fort de chaque son. Si le style de la cliente existe déjà, sa partie "sons" est mise à jour.
import json
import os
import re
import subprocess
import sys

import numpy as np
import scipy.io.wavfile as wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402

D = os.path.join(chemins.PUBLIC, "sons", "studio")
FIN = "aformat=sample_fmts=fltp:channel_layouts=stereo,aresample=48000"
CIBLES = {"whoosh": -16, "whoosh_court": -18, "montee": -17, "impact": -15, "scintillement": -21, "clic": -18, "pop": -18,
          "whoosh_lent": -16, "swipe": -18, "double_clic": -18, "frappe": -20}


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


def debut(son):
    """Début du son : on saute le silence de départ (chaque fichier Pixabay a le sien)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", son, "-af", "silencedetect=n=-45dB:d=0.02", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[\d.]+).*?silence_end: ([\d.]+)", r, re.S)
    return float(m.group(2)) if m and float(m.group(1)) <= 0.01 and float(m.group(2)) < 1 else 0.0


def crete(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.search(r"max_volume: (-?[\d.]+)", r).group(1))


def main():
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("swoosh")
    p.add_argument("clic")
    p.add_argument("--pop")
    p.add_argument("--scintillement")
    p.add_argument("--clavier")
    a = p.parse_args()
    swoosh, clic = os.path.abspath(a.swoosh), os.path.abspath(a.clic)
    for f in (swoosh, clic, a.pop, a.scintillement, a.clavier):
        if f and not os.path.exists(f):
            raise SystemExit(f"Son introuvable : {f}")
    os.makedirs(D, exist_ok=True)
    s0, c0 = debut(swoosh), debut(clic)
    s1 = s0 + 0.23  # cœur du souffle, pour l'impact
    o = lambda n: os.path.join(D, f"{n}.wav")  # noqa: E731

    # whoosh : le swoosh tel quel, débarrassé du silence du début
    ffmpeg("-ss", f"{s0}", "-t", "0.75", "-i", swoosh, "-af", f"afade=t=out:st=0.55:d=0.2,{FIN}", o("whoosh"))
    # whoosh court : même souffle, plus rapide (petites animations, mots forts)
    ffmpeg("-ss", f"{s0}", "-t", "0.75", "-i", swoosh, "-af", f"rubberband=tempo=1.7,afade=t=out:st=0.3:d=0.14,{FIN}", o("whoosh_court"))
    # montée : le swoosh à l'envers, étiré et un peu plus haut : il « aspire » vers l'animation
    ffmpeg("-ss", f"{s0}", "-t", "0.75", "-i", swoosh, "-af", f"areverse,rubberband=tempo=0.65:pitch=1.19,afade=t=in:d=0.5:curve=exp,{FIN}", o("montee"))
    # impact : swoosh plus grave et resserré, avec le clic très grave en attaque
    ffmpeg("-ss", f"{s1}", "-t", "0.5", "-i", swoosh, "-ss", f"{c0}", "-t", "0.2", "-i", clic, "-filter_complex",
           "[0]rubberband=pitch=0.67,lowpass=f=700,afade=t=in:d=0.01,afade=t=out:st=0.15:d=0.3[s];"
           f"[1]rubberband=pitch=0.5,lowpass=f=1500,volume=0.8[c];[s][c]amix=inputs=2:normalize=0,{FIN}", o("impact"))
    # scintillement : son vrai son s'il en a un, sinon trois clics aigus qui s'égrènent, avec un écho léger
    if a.scintillement:
        ffmpeg("-ss", f"{debut(a.scintillement)}", "-t", "1.4", "-i", os.path.abspath(a.scintillement), "-af", f"afade=t=out:st=1.0:d=0.4,{FIN}", o("scintillement"))
    else:
        ffmpeg("-ss", f"{c0}", "-t", "0.2", "-i", clic, "-filter_complex",
               "[0]asplit=3[a][b][c];[a]rubberband=pitch=2.0[a2];[b]rubberband=pitch=2.52,adelay=70|70,volume=0.8[b2];"
               "[c]rubberband=pitch=3.0,adelay=140|140,volume=0.6[c2];[a2][b2][c2]amix=inputs=3:normalize=0,"
               f"highpass=f=1800,aecho=0.8:0.5:90:0.25,{FIN}", o("scintillement"))
    # clic : le clic tel quel
    ffmpeg("-ss", f"{c0}", "-t", "0.25", "-i", clic, "-af", f"afade=t=out:st=0.18:d=0.07,{FIN}", o("clic"))
    # pop : son vrai pop s'il en a un, sinon le clic plus grave et plus doux (un « toc »)
    if a.pop:
        ffmpeg("-ss", f"{debut(a.pop)}", "-t", "0.3", "-i", os.path.abspath(a.pop), "-af", f"afade=t=out:st=0.18:d=0.12,{FIN}", o("pop"))
    else:
        ffmpeg("-ss", f"{c0}", "-t", "0.25", "-i", clic, "-af", f"rubberband=pitch=0.7,lowpass=f=3000,afade=t=out:st=0.12:d=0.1,{FIN}", o("pop"))

    # --- bibliothèque de l'éditeur (bruitages à glisser dans la frise)
    # whoosh lent : le swoosh étiré, plus ample (grands changements de plan)
    ffmpeg("-ss", f"{s0}", "-t", "0.75", "-i", swoosh, "-af", f"rubberband=tempo=0.6,afade=t=out:st=0.9:d=0.35,{FIN}", o("whoosh_lent"))
    # swipe : le swoosh à l'envers, rapide (un geste de balayage)
    ffmpeg("-ss", f"{s0}", "-t", "0.75", "-i", swoosh, "-af", f"areverse,rubberband=tempo=1.8,afade=t=in:d=0.12,afade=t=out:st=0.33:d=0.08,{FIN}", o("swipe"))
    # double clic : deux clics rapprochés
    ffmpeg("-ss", f"{c0}", "-t", "0.25", "-i", clic, "-filter_complex",
           f"[0]asplit=2[a][b];[b]adelay=110|110,volume=0.85[b2];[a][b2]amix=inputs=2:normalize=0,afade=t=out:st=0.3:d=0.06,{FIN}", o("double_clic"))
    # frappe : une seconde de clavier ; son vrai son s'il en a un, sinon neuf clics de hauteurs et de forces différentes
    if a.clavier:
        ffmpeg("-ss", f"{debut(a.clavier)}", "-t", "1.05", "-i", os.path.abspath(a.clavier), "-af", f"afade=t=out:st=0.8:d=0.25,{FIN}", o("frappe"))
    else:
        touches = [(0, 1.0, 1.0), (95, 1.18, 0.7), (180, 0.92, 0.85), (300, 1.25, 0.6), (370, 1.05, 0.9), (480, 0.95, 0.65),
                   (600, 1.2, 0.8), (680, 1.0, 0.55), (800, 1.12, 0.75)]
        chaines = ";".join(f"[{k}]rubberband=pitch={h},lowpass=f=4500,volume={v},adelay={t}|{t}[t{k}]" for k, (t, h, v) in enumerate(touches))
        entrees = [x for _ in touches for x in ("-ss", f"{c0}", "-t", "0.12", "-i", clic)]
        ffmpeg(*entrees, "-filter_complex", chaines + ";" + "".join(f"[t{k}]" for k in range(len(touches)))
               + f"amix=inputs={len(touches)}:normalize=0,afade=t=out:st=0.85:d=0.2,{FIN}", o("frappe"))

    # niveaux : discrets, et cohérents entre eux (crête en dBFS)
    for nom, cible in CIBLES.items():
        f = o(nom)
        ffmpeg("-i", f, "-af", f"volume={cible - crete(f):.2f}dB", f + ".tmp.wav")
        os.replace(f + ".tmp.wav", f)

    # moment fort de chaque son : le moteur fait démarrer le son plus tôt pour que ce pic tombe pile sur l'animation
    pics = {}
    for nom in CIBLES:
        sr, a = wavfile.read(o(nom))
        a = np.abs(a.astype(np.float32))
        a = a.max(axis=1) if a.ndim > 1 else a
        h = sr // 100  # tranches de 10 ms
        pics[nom] = round(float(np.argmax(a[: len(a) // h * h].reshape(-1, h).max(axis=1))) * h / sr, 2)
    json.dump(pics, open(os.path.join(D, "pics.json"), "w"), indent=1)
    print("Bruitages prêts dans", D)
    print("Pics (s) :", pics)
    try:
        chemin_style = chemins.style_du_projet(chemins.trouver_projet(swoosh))
    except SystemExit:
        return
    style = json.load(open(chemin_style, encoding="utf-8"))
    sons = style.setdefault("sons", {})
    sons.setdefault("actifs", True)
    sons.setdefault("volume", 1)
    for nom in ("whoosh", "montee", "impact", "scintillement", "clic", "pop"):
        sons[nom] = {"src": f"sons/studio/{nom}.wav", "pic": pics[nom]}
    json.dump(style, open(chemin_style, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("Style mis à jour :", chemin_style)


if __name__ == "__main__":
    main()
