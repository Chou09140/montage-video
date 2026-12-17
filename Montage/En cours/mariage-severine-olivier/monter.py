# Film du mariage de Séverine & Olivier (5 septembre 2026) — format YouTube 1920 x 1080, 25 i/s.
# Usage : python monter.py [--apercu]   (lancé depuis la racine du dossier)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter

RACINE = os.getcwd()
BRUT = "Montage/1. Vidéos brutes/Mariage Séverine et Olivier"
TRAV = "Montage/En cours/mariage-severine-olivier"
SEG = f"{TRAV}/plans"
LUT = f"{TRAV}/boheme-sauge-dore.cube"
MUSIQUE = f"{BRUT}/musique/Aleksey Chistilin - Pictures from the Past.mp3"
POL = os.path.expanduser("~/studio-outils/polices") if os.path.isdir(os.path.expanduser("~/studio-outils/polices")) \
    else ".studio/skill-claude/carrousels-maritchu/polices"
APERCU = "--apercu" in sys.argv
W, H = (960, 540) if APERCU else (1920, 1080)
FPS = 25
FONDU = 0.6  # fondu enchaîné par défaut

def src(n):
    return f"{BRUT}/drone/{n}.MP4" if n.startswith("DJI") else f"{BRUT}/{n}.MOV"

# (vidéo, début dans la vidéo, durée à l'écran, fondu AVANT ce plan)
PLANS = [
    # — Ouverture : le lieu vu du ciel, l'arrivée de Séverine —
    ("DJI_0206", 1.0, 8.0, 0), ("DJI_0197", 13.0, 5.5, 1.0), ("DJI_0197", 33.0, 5.0, FONDU),
    ("DJI_0198", 3.0, 5.0, FONDU), ("MVI_4369", 0.0, 2.0, FONDU), ("MVI_4370", 4.0, 5.0, FONDU),
    ("MVI_4373", 3.0, 4.5, FONDU), ("MVI_4373", 21.0, 4.5, FONDU), ("MVI_4371", 7.5, 4.0, FONDU),
    ("MVI_4372", 9.0, 4.0, FONDU), ("MVI_4373", 41.0, 4.0, FONDU),
    # — La mairie —
    ("MVI_4375", 4.0, 4.0, FONDU), ("MVI_4383", 1.0, 4.0, FONDU), ("MVI_4377", 2.0, 4.0, FONDU),
    ("MVI_4381", 30.0, 4.0, FONDU), ("MVI_4375", 50.0, 4.0, FONDU), ("MVI_4382", 8.0, 4.0, FONDU),
    ("MVI_4379", 8.0, 4.5, FONDU),
    # — Les voix : le oui, Séverine, Olivier —
    ("MVI_4376", 17.8, 9.6, FONDU, "voix"), ("MVI_4378", 65.5, 14.8, FONDU, "voix"),
    ("MVI_4379", 0.0, 6.1, 0.4, "voix"), ("MVI_4380", 7.0, 7.8, 0.4, "voix:MVI_4379:54.8"),
    ("MVI_4384", 96.0, 4.0, FONDU),
    # — La sortie, le couple, l'arche —
    ("MVI_4386", 8.0, 4.5, FONDU, "ambiance:0.30"), ("MVI_4387", 5.0, 3.5, FONDU, "ambiance:0.25"),
    ("DJI_0199", 30.0, 4.0, FONDU), ("MVI_4394", 1.0, 4.0, FONDU), ("MVI_4393", 4.0, 3.5, FONDU),
    ("MVI_4395", 1.0, 3.5, FONDU), ("MVI_4395", 12.0, 3.0, FONDU), ("MVI_4399", 2.0, 3.5, FONDU),
    ("MVI_4400", 14.0, 3.5, FONDU), ("MVI_4400", 24.5, 3.5, FONDU),
    # — La soirée —
    ("DJI_0202", 20.0, 3.5, FONDU), ("MVI_4401", 2.0, 3.0, FONDU), ("MVI_4410", 28.0, 3.5, FONDU),
    ("MVI_4414", 16.0, 3.5, FONDU, "ambiance:0.20"), ("MVI_4417", 0.5, 3.0, FONDU), ("MVI_4407", 2.0, 3.0, FONDU),
    # — Maxime, puis la première danse et la fin —
    ("MVI_4413", 93.0, 4.6, FONDU, "voix"), ("MVI_4413", 103.6, 4.0, 0.04, "voix:MVI_4413:97.56"),
    ("MVI_4419", 3.0, 4.5, FONDU), ("MVI_4420", 42.0, 4.5, FONDU), ("MVI_4421", 26.0, 4.0, FONDU),
    ("MVI_4420", 50.0, 4.0, FONDU), ("MVI_4419", 10.0, 4.0, FONDU), ("MVI_4421", 34.0, 4.0, FONDU),
    ("DJI_0204", 55.0, 0, 1.2),  # dernier plan : rempli jusqu'à la fin
]

def duree_musique():
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", MUSIQUE]))

def timeline():
    """Début de chaque plan sur le film (les fondus chevauchent)."""
    fin_film = duree_musique() - 1.0
    t, out = 0.0, []
    for i, p in enumerate(PLANS):
        f = p[3] if i else 0
        debut = t - f
        d = p[2] if p[2] else fin_film - debut
        out.append((debut, d, f))
        t = debut + d
    return out

def rendre_plan(i, p, d):
    nom, debut = p[0], p[1]
    sortie = f"{SEG}/{i:02d}_{nom}{'_ap' if APERCU else ''}.mp4"
    if os.path.exists(sortie):
        return sortie
    drone = nom.startswith("DJI")
    # drone filmé à 30 i/s : lu à 25 i/s, il passe en léger ralenti, sans saccade
    vit = "setpts=(PTS-STARTPTS)*30000/1001/25," if drone else "setpts=PTS-STARTPTS,"
    lu = d * (30000 / 1001 / 25) if drone else d
    vf = (f"{vit}fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
          f"lut3d='{LUT}',format=yuv420p")
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{debut}", "-t", f"{lu + 0.5}",
                    "-i", src(nom), "-an", "-vf", vf, "-t", f"{d:.3f}", "-r", str(FPS),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-g", "25", sortie], check=True)
    return sortie

def texte_png(chemin, lignes):
    """lignes : liste de (texte, police, taille, y, espacement) ; blanc avec ombre douce."""
    img = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    ombre = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    for morceaux, y in lignes:
        # morceaux : [(texte, police, taille)] posés côte à côte, centrés
        fonts = [ImageFont.truetype(f"{POL}/{pol}", taille) for _, pol, taille in morceaux]
        largeurs = [ImageDraw.Draw(img).textlength(t, font=f) for (t, _, _), f in zip(morceaux, fonts)]
        x = (1920 - sum(largeurs)) / 2
        for (t, _, taille), f, l in zip(morceaux, fonts, largeurs):
            for calque, coul in ((ombre, (20, 25, 20, 150)), (img, (250, 246, 238, 255))):
                ImageDraw.Draw(calque).text((x, y), t, font=f, fill=coul, anchor="ls")
            x += l
    ombre = ombre.filter(ImageFilter.GaussianBlur(10))
    final = Image.alpha_composite(ombre, img)
    if APERCU:
        final = final.resize((W, H), Image.LANCZOS)
    final.save(chemin)

def main():
    os.makedirs(SEG, exist_ok=True)
    tl = timeline()
    with ThreadPoolExecutor(2) as ex:
        fichiers = list(ex.map(lambda a: rendre_plan(*a), [(i, p, tl[i][1]) for i, p in enumerate(PLANS)]))

    titre = f"{TRAV}/titre{'_ap' if APERCU else ''}.png"
    fin = f"{TRAV}/fin{'_ap' if APERCU else ''}.png"
    texte_png(titre, [([("Séverine ", "Fraunces-400.ttf", 118), ("&", "Caveat-500.ttf", 150),
                        ("  Olivier", "Fraunces-400.ttf", 118)], 560),
                      ([("5  S E P T E M B R E  2 0 2 6", "OpenSans-400.ttf", 34)], 650)])
    texte_png(fin, [([("C'est toi, c'est moi, c'est ", "Fraunces-400-italique.ttf", 96),
                      ("nous.", "Caveat-500.ttf", 128)], 580)])

    # — Image : fondus enchaînés —
    args = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error"]
    for f in fichiers:
        args += ["-i", f]
    args += ["-loop", "1", "-i", titre, "-loop", "1", "-i", fin, "-i", MUSIQUE]
    n = len(fichiers)
    fc, prec = [], "[0:v]"
    cumul = tl[0][1]
    for i in range(1, n):
        debut, d, f = tl[i]
        sortie = f"[x{i}]"
        fc.append(f"{prec}[{i}:v]xfade=transition=fade:duration={max(f, 0.04):.3f}:offset={debut:.3f}{sortie}")
        prec = sortie
    total = tl[-1][0] + tl[-1][1]
    fc.append(f"{prec}fade=t=in:st=0:d=1.5,fade=t=out:st={total - 2.5:.3f}:d=2.5[film]")
    t_titre, t_fin = (2.0, 9.5), (tl[-1][0] + 2.0, total - 1.0)
    fc.append(f"[{n}:v]format=rgba,fade=t=in:st={t_titre[0]}:d=1.5:alpha=1,"
              f"fade=t=out:st={t_titre[1] - 1.5}:d=1.5:alpha=1,trim=0:{t_titre[1]}[ti]")
    fc.append(f"[{n + 1}:v]format=rgba,fade=t=in:st={t_fin[0]}:d=1.5:alpha=1,"
              f"fade=t=out:st={t_fin[1] - 1.2}:d=1.2:alpha=1,trim=0:{t_fin[1]}[tf]")
    fc.append("[film][ti]overlay=0:0:eof_action=pass[f1];[f1][tf]overlay=0:0:eof_action=pass,format=yuv420p[v]")

    # — Son : musique, voix (musique baissée), ambiance —
    voix, amb, baisses = [], [], []
    k = n + 3
    for i, p in enumerate(PLANS):
        if len(p) < 5:
            continue
        debut, d, f = tl[i]
        mode = p[4]
        if mode.startswith("voix"):
            parts = mode.split(":")
            nom, s0 = (parts[1], float(parts[2])) if len(parts) == 3 else (p[0], p[1])
            t0 = debut + (f if f > 0.1 else 0) * 0.5
            dd = d - (t0 - debut)
            s0 += (t0 - debut)
            args += ["-ss", f"{s0:.3f}", "-t", f"{dd:.3f}", "-i", src(nom)]
            voix.append((k, t0, dd)); baisses.append((t0, t0 + dd)); k += 1
        elif mode.startswith("ambiance"):
            vol = float(mode.split(":")[1])
            args += ["-ss", f"{p[1]:.3f}", "-t", f"{d:.3f}", "-i", src(p[0])]
            amb.append((k, debut, d, vol)); k += 1
    etiq = []
    for j, (idx, t0, dd) in enumerate(voix):
        fc.append(f"[{idx}:a]aformat=channel_layouts=mono,highpass=f=90,afftdn=nf=-25,"
                  f"loudnorm=I=-13:TP=-2:LRA=9,afade=t=in:d=0.12,afade=t=out:st={dd - 0.35:.3f}:d=0.35,"
                  f"adelay={int(t0 * 1000)}:all=1,apad[vo{j}]")
        etiq.append(f"[vo{j}]")
    for j, (idx, t0, dd, vol) in enumerate(amb):
        fc.append(f"[{idx}:a]aformat=channel_layouts=stereo,volume={vol},afade=t=in:d=0.8,"
                  f"afade=t=out:st={dd - 1.0:.3f}:d=1.0,adelay={int(t0 * 1000)}:all=1,apad[am{j}]")
        etiq.append(f"[am{j}]")
    # musique : baissée à 18 % pendant les voix, avec des rampes douces
    expr = "1"
    for a, b in baisses:
        r = 0.8
        expr = (f"if(between(t,{a - r:.2f},{b + r:.2f}),"
                f"max(0.18,1-0.82*min(min((t-({a - r:.2f}))/{r},1),min(({b + r:.2f}-t)/{r},1))),{expr})")
    fc.append(f"[{n + 2}:a]aformat=channel_layouts=stereo,volume='{expr}':eval=frame,"
              f"afade=t=out:st={total - 4:.3f}:d=4[mu]")
    fc.append(f"[mu]{''.join(etiq)}amix=inputs={1 + len(etiq)}:normalize=0:duration=first,"
              f"atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
    with open(f"{TRAV}/filtre.txt", "w") as fh:
        fh.write(";\n".join(fc))
    nom_sortie = (f"{TRAV}/apercu-mariage.mp4" if APERCU
                  else "Montage/Vidéos finies/2026-12-17-mariage-severine-olivier.mp4")
    args += ["-filter_complex_script", f"{TRAV}/filtre.txt", "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}",
             "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast" if APERCU else "slow",
             "-crf", "23" if APERCU else "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
             "-movflags", "+faststart", nom_sortie]
    subprocess.run(args, check=True)
    json.dump([{"plan": i, "video": p[0], "debut_film": round(tl[i][0], 2), "duree": round(tl[i][1], 2)}
               for i, p in enumerate(PLANS)], open(f"{TRAV}/timeline.json", "w"), indent=1, ensure_ascii=False)
    print("OK", nom_sortie, round(total, 2))

if __name__ == "__main__":
    main()
