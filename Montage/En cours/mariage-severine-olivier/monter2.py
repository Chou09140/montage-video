# Film du mariage de Séverine & Olivier (5 septembre 2026), version 2 — format YouTube 1920 x 1080, 25 i/s.
# Voix longues avec des plans par-dessus, plans stabilisés, coupes calées sur la musique, transitions et bruitages.
# Usage (depuis la racine du dossier) : python monter2.py [--apercu]
import hashlib, json, math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BRUT = "Montage/1. Vidéos brutes/Mariage Séverine et Olivier"
TRAV = "Montage/En cours/mariage-severine-olivier"
PLANS_DIR = f"{TRAV}/plans2"
LUT = f"{TRAV}/boheme-sauge-dore.cube"
MUSIQUE = f"{BRUT}/musique/Aleksey Chistilin - Pictures from the Past.mp3"
SWOOSH = "Montage/3. Bruitages/swoosh.mp3"
POL = ".studio/skill-claude/carrousels-maritchu/polices"
APERCU = "--apercu" in sys.argv
W, H = (960, 540) if APERCU else (1920, 1080)
FPS = 25
BONUS = f"{BRUT}/ajouts/IMG_8411.MOV"   # les coulisses, après le film
CARTON = 5.5                            # durée du texte avant le bonus
XF_MUS = 1.2  # fondu entre deux morceaux de musique

# Transitions : (type xfade, durée, bruitage)
TR = {
    "coupe": ("fade", 0.04, None), "fondu": ("fade", 0.7, None), "fondu_long": ("fade", 1.2, None),
    "flash": ("fadewhite", 0.5, "swoosh"), "zoom": ("zoomin", 0.5, "swoosh"),
    "glisse": ("smoothleft", 0.55, "swoosh"), "glisse_d": ("smoothright", 0.55, "swoosh"),
    "flou": ("hblur", 0.7, None), "noir": ("fadeblack", 1.0, None),
}

def src(n):
    if n == "OSMO_170657":  # les mariés dehors, devant les arbres (petite caméra DJI)
        return f"{BRUT}/ajouts/DJI_20260905_170657_136_video.MP4"
    if n.startswith("DJI"):
        return f"{BRUT}/drone/{n}.MP4"
    if n.startswith("IMG"):  # vidéos du téléphone, envoyées en plus
        return f"{BRUT}/ajouts/{n}.MOV"
    return f"{BRUT}/{n}.MOV"

# ---------------------------------------------------------------- la musique et ses temps
def duree(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", f]))

def temps_musique():
    cache = f"{TRAV}/temps-musique.npy"
    if not os.path.exists(cache):
        import librosa
        y, sr = librosa.load(MUSIQUE, sr=22050)
        _, b = librosa.beat.beat_track(y=y, sr=sr)
        np.save(cache, librosa.frames_to_time(b, sr=sr))
    return np.load(cache)

BEATS = temps_musique()
def snap(t):
    return float(BEATS[np.argmin(abs(BEATS - t))])

FIN_MUS = duree(MUSIQUE)
M_INTRO_FIN, M_CALME, M_FETE, M_FIN = snap(49.1), snap(76.0), snap(109.0), snap(165.0)

# ---------------------------------------------------------------- les blocs du film
# plan : (vidéo, début | "sync", durée, transition d'entrée, [option]) ; option "amb:0.3" = son d'ambiance du plan
# voix : (vidéo, début, fin) — passages de parole, enchaînés avec un petit silence
BLOCS = [
    dict(nom="ouverture", musique=[(0.0, M_INTRO_FIN)], caler=True,
         # voix d'Olivier dès 0:23, avec la vidéo où il la dit en surimpression
         voix_off=("MVI_4379", 0.0, 12.1, 23.0), plans=[
        ("DJI_0206", 0.5, 7.4, "fondu"), ("DJI_0197", 13.0, 3.7, "fondu"), ("MVI_4395", 12.0, 3.7, "fondu"),
        ("DJI_0198", 9.0, 3.7, "fondu"), ("MVI_4369", 0.0, 1.9, "flash"), ("MVI_4370", 4.0, 2.8, "coupe"),
        ("MVI_4373", 3.0, 2.8, "glisse"), ("MVI_4373", 21.0, 2.8, "coupe"), ("MVI_4371", 7.5, 2.8, "coupe"),
        ("MVI_4372", 19.0, 2.3, "coupe"), ("MVI_4373", 30.0, 2.8, "coupe"),
        ("MVI_4371", 18.5, 2.8, "coupe"), ("MVI_4373", 46.0, 3.7, "flou"), ("IMG_7113", 1.0, 2.8, "coupe"),
        ("IMG_7114", 10.0, 2.8, "coupe"), ("IMG_7115", 2.5, 0, "coupe"),
    ]),
    dict(nom="voeux", musique_depuis=M_INTRO_FIN, boucle=(M_CALME, M_FETE), avance=3.5, fin_silence=5.5,
         intro=("IMG_7116", 3.0, "fondu"), queue=("OSMO_170657", 7.0, "fondu"),    # les mariés ensemble, dehors
         # (vidéo, début, fin, [plans posés par-dessus : "S" = on voit la personne qui parle])
         # option : {"gap": silence avant, "sauts": [(début, fin)] passages retirés,
         #           "amb": volume = son d'ambiance, "muet": image seule}
         # plan posé par-dessus : (vidéo, début[, durée imposée])
         voix=[[("MVI_4376", 1.5, 7.6, ["S"]),                                             # elle dit oui
                ("MVI_4376", 9.75, 27.2, [("MVI_4383", 0.5, 5.0), "S"],                    # le oui d'Olivier
                 {"gap": 0.3, "sauts": [(10.75, 12.95)]}),
                ("MVI_4376", 43.5, 49.5, ["S"], {"gap": 0.2, "amb": 0.6})],                # applaudissements
               [("MVI_4378", 23.6, 33.4, ["S", ("MVI_4398", 15.0)]),                        # Séverine
                ("MVI_4378", 72.9, 82.965, [("MVI_4393", 4.0), "S"],
                 {"gap": 3.0, "sauts": [(79.95, 82.6)]}),
                ("MVI_4378", 84.94, 98.1, [("DJI_0202", 13.0), "S", ("IMG_7119", 11.0), ("IMG_7118", 60.0), "S"],
                 {"gap": 0.0})],
               [("MVI_4379", 24.1, 29.4, ["S", ("IMG_7118", 11.0)], {"gap": 0.8}),       # Olivier
                ("MVI_4379", 50.35, 62.3, ["S", ("MVI_4380", 7.0)])]]),
    dict(nom="fete", musique=[(M_FETE, M_FIN)], caler=True, plans=[
        ("MVI_4386", 9.0, 3.7, "flash", "amb:0.35"), ("MVI_4387", 3.0, 2.3, "coupe", "amb:0.3"),
        ("MVI_4385", 7.8, 2.3, "coupe"),
        ("DJI_0199", 30.0, 3.2, "zoom"), ("MVI_4389", 3.0, 2.3, "coupe"), 
        ("MVI_4398", 28.0, 2.8, "coupe", "amb:0.25"), ("MVI_4395", 1.5, 2.8, "glisse"),
        ("MVI_4399", 2.0, 2.3, "coupe"), ("MVI_4400", 14.0, 2.8, "coupe"),
        ("MVI_4400", 24.5, 2.8, "coupe"), ("DJI_0201", 5.0, 2.8, "glisse_d"), 
        ("MVI_4401", 7.0, 2.3, "flou"), ("IMG_7133", 5.0, 1.9, "coupe"),
        ("MVI_4405", 4.0, 2.3, "flash", "amb:0.3"), ("MVI_4405", 12.0, 2.3, "coupe"),
        ("MVI_4405", 20.0, 2.3, "coupe"), ("MVI_4405", 80.0, 2.3, "coupe"),
        ("MVI_4410", 27.0, 2.3, "glisse"), ("IMG_7130", 36.0, 2.3, "coupe"),
        ("IMG_7132", 12.0, 1.9, "coupe"), ("MVI_4406", 15.0, 2.3, "coupe"),
        ("MVI_4414", 22.0, 2.8, "zoom", "amb:0.25"), ("MVI_4417", 0.5, 2.3, "coupe"), ("MVI_4407", 2.0, 0, "coupe"),
    ]),
    dict(nom="maxime", boucle=(M_CALME, M_FETE), avance=3.0, fin_silence=5.0,
         intro=("MVI_4407", 3.9, "coupe"), queue=("MVI_4413", 163.0, "fondu"),
         ambiance=[("MVI_4413", 157.5, 166.0, 0.5)],
         voix=[[("MVI_4413", 94.5, 108.0, ["S", ("MVI_4413", 44.0), ("MVI_4413", 106.0)]),
                ("MVI_4413", 127.95, 135.45, ["S", ("MVI_4413", 114.0)]),
                ("MVI_4413", 155.95, 157.5, ["S"])]]),
    dict(nom="fin", musique=[(M_FIN, FIN_MUS - 8.0)], caler=True, plans=[
        ("MVI_4420", 19.0, 3.7, "flash"), ("MVI_4421", 26.0, 3.7, "fondu"),
        ("MVI_4420", 50.0, 3.7, "fondu"), ("MVI_4419", 2.0, 2.8, "fondu"), ("MVI_4421", 34.0, 3.7, "fondu"), ("MVI_4421", 42.0, 3.5, "fondu"),
        ("DJI_0204", 55.0, 0, "fondu_long"),
    ]),
]

# ---------------------------------------------------------------- construction de la ligne de temps
def duree_piece(s0, s1, o):
    return s1 - s0 - sum(b - a for a, b in o.get("sauts", []))

def source_de(s0, x, o):
    """temps dans la vidéo d'origine, x secondes après le début de la pièce (en sautant les passages retirés)"""
    t = s0 + x
    for a, b in sorted(o.get("sauts", [])):
        if t >= a:
            t += b - a
    return t

def construire():
    morceaux_mus = []   # (début film, début musique, fin musique)
    plans, voix, amb, sfx = [], [], [], []
    t_film = 0.0
    for b in BLOCS:
        debut_bloc = t_film
        # durée du bloc
        if "voix" in b:
            t = b["avance"]
            pieces, auto = [], [(b["intro"][0], b["intro"][1], None, b["intro"][2])]
            gi_prec = None
            for gi, groupe in enumerate(b["voix"]):
                for pi, piece in enumerate(groupe):
                    v, s0, s1, items = piece[:4]
                    o = piece[4] if len(piece) > 4 else {}
                    if gi or pi:
                        t += o.get("gap", 0.5 if pi else 1.6)
                    tp = debut_bloc + t
                    dp = duree_piece(s0, s1, o)
                    if "amb" in o:
                        amb.append((v, s0, s1, o["amb"], tp))
                    elif not o.get("muet"):
                        pieces.append((v, s0, s1, tp, o))
                    fixe = sum(it[2] for it in items if it != "S" and len(it) > 2)
                    libres = [1.3 if it == "S" else 1.0 for it in items if it == "S" or len(it) == 2]
                    tt = tp
                    for it in items:
                        if it != "S" and len(it) > 2:
                            dd = it[2]
                        else:
                            dd = (dp - fixe) * (1.3 if it == "S" else 1.0) / sum(libres)
                        if it == "S":
                            auto.append((v, source_de(s0, tt - tp, o), tt, "fondu"))
                        else:
                            auto.append((it[0], it[1], tt, "fondu"))
                        tt += dd
                    t += dp
            longueur = t + b["fin_silence"]
            auto.append((b["queue"][0], b["queue"][1], debut_bloc + t + 0.3, b["queue"][2]))
            voix.extend(pieces)
            for (v, s0, s1, vol) in b.get("ambiance", []):
                amb.append((v, s0, s1, vol, debut_bloc + t + 0.3))
            # musique : la suite, puis la boucle calme autant que nécessaire
            mus, reste, m = [], longueur, b.get("musique_depuis")
            if m is not None:
                l = min(M_FETE - m, reste)
                mus.append((m, m + l)); reste -= l
            while reste > 0.5:
                l = min(b["boucle"][1] - b["boucle"][0], reste)
                fin = snap(b["boucle"][0] + l) if l < b["boucle"][1] - b["boucle"][0] else b["boucle"][1]
                mus.append((b["boucle"][0], fin)); reste -= fin - b["boucle"][0]
            longueur = sum(e - s for s, e in mus)
            # plans posés aux temps calculés (début film = auto[i][2], le 1er = début du bloc)
            liste = []
            for i, (v, s0, tdeb, tr) in enumerate(auto):
                tdeb = debut_bloc if tdeb is None else tdeb
                tfin = auto[i + 1][2] if i + 1 < len(auto) else debut_bloc + longueur
                trd = TR[tr][1] if plans else 0.0
                # le fondu se fait avant le temps prévu : la synchro de la voix reste juste
                liste.append(dict(video=v, src=max(0.0, s0 - trd), debut=tdeb - trd, duree=tfin - tdeb + trd,
                                  tr=tr, opt="", bloc=b["nom"]))
                if TR[tr][2] and plans:
                    sfx.append((TR[tr][2], tdeb - trd - 0.25))
                plans.append(liste[-1])
            tf = debut_bloc
            for s_, e_ in mus:
                morceaux_mus.append((tf, s_, e_)); tf += e_ - s_
            t_film = debut_bloc + longueur
            continue
        else:
            pieces = []
            if "voix_off" in b:
                v, s0, s1, t0 = b["voix_off"]
                voix.append((v, s0, s1, debut_bloc + t0, {"surimp": True, "duck": 0.3}))
            mus = b["musique"]
            longueur = sum(e - s for s, e in mus)
        tf = debut_bloc
        for s, e in mus:
            morceaux_mus.append((tf, s, e)); tf += e - s
        # plans du bloc
        fin_bloc = debut_bloc + longueur
        temps_battus = []
        for (f0, s, e) in morceaux_mus:
            for bt in BEATS[(BEATS >= s) & (BEATS < e)]:
                temps_battus.append(f0 + bt - s)
        temps_battus = np.array(temps_battus)
        t = debut_bloc
        for i, p in enumerate(b["plans"]):
            nom, s0, d, tr = p[:4]
            opt = p[4] if len(p) > 4 else ""
            trd = TR[tr][1] if plans else 0.0
            debut = t - trd if plans else t
            if d == 0 or i == len(b["plans"]) - 1:
                fin = fin_bloc
            else:
                fin = debut + d
                if b.get("caler"):
                    fin = float(temps_battus[np.argmin(abs(temps_battus - fin))])
            if nom == "sync":
                v, a, z, tp = pieces[s0]
                s_src = a + (debut - tp)
                if s_src < a - 1.5 or s_src + (fin - debut) > z + 2.5:
                    print(f"  attention : plan synchro {b['nom']} n°{i} décalé ({s_src - a:.1f} s)")
                nom, s0 = v, max(0.0, s_src)
            plans.append(dict(video=nom, src=s0, debut=debut, duree=fin - debut, tr=tr, opt=opt, bloc=b["nom"]))
            if TR[tr][2] and len(plans) > 1:
                sfx.append((TR[tr][2], debut - 0.25))
            if opt.startswith("amb"):
                amb.append((nom, s0, s0 + fin - debut, float(opt.split(":")[1]), debut))
            t = fin
        t_film = fin_bloc
    q = lambda x: round(x * FPS) / FPS
    for p in plans:
        fin = q(p["debut"] + p["duree"]); p["debut"] = q(p["debut"]); p["duree"] = fin - p["debut"]
    return morceaux_mus, plans, voix, amb, sfx, q(t_film)

# ---------------------------------------------------------------- rendu d'un plan (stabilisé, étalonné)
def rendre(p):
    nom, s = p["video"], p["src"]
    d = math.ceil((p["duree"] + 0.3) * 2) / 2
    cle = hashlib.md5(f"{nom}{s:.3f}{d:.1f}{W}v3".encode()).hexdigest()[:10]
    sortie = f"{PLANS_DIR}/{nom}_{cle}.mp4"
    if os.path.exists(sortie):
        return sortie
    drone = nom.startswith("DJI")
    marge = min(1.0, s)
    if drone:  # 30 i/s lus à 25 i/s : léger ralenti naturel
        lu = d * 30000 / 1001 / 25
        vf = "setpts=(PTS-STARTPTS)*30000/1001/25"
        entree = ["-ss", f"{s}", "-t", f"{lu + 0.5}", "-i", src(nom)]
    else:
        trf = f"{PLANS_DIR}/{nom}_{cle}.trf"
        entree = ["-ss", f"{s - marge}", "-t", f"{d + marge + 1.0}", "-i", src(nom)]
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *entree, "-vf",
                        f"vidstabdetect=shakiness=7:accuracy=12:result={trf}", "-f", "null", "-"], check=True)
        vf = (f"vidstabtransform=input={trf}:smoothing=18:optzoom=1:interpol=bicubic,unsharp=5:5:0.4,"
              f"trim=start={marge},setpts=PTS-STARTPTS")
    vf += (f",fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
           f"lut3d='{LUT}',tpad=stop_mode=clone:stop_duration=3,format=yuv420p")
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *entree, "-an", "-vf", vf,
                    "-t", f"{d:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
                    "-g", "25", sortie], check=True)
    return sortie

def texte_png(chemin, lignes):
    img = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    ombre = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    for morceaux, y in lignes:
        fonts = [ImageFont.truetype(f"{POL}/{pol}", taille) for _, pol, taille in morceaux]
        largeurs = [ImageDraw.Draw(img).textlength(t, font=f) for (t, _, _), f in zip(morceaux, fonts)]
        x = (1920 - sum(largeurs)) / 2
        for (t, _, _), f, l in zip(morceaux, fonts, largeurs):
            for calque, coul in ((ombre, (20, 25, 20, 150)), (img, (250, 246, 238, 255))):
                ImageDraw.Draw(calque).text((x, y), t, font=f, fill=coul, anchor="ls")
            x += l
    final = Image.alpha_composite(ombre.filter(ImageFilter.GaussianBlur(10)), img)
    if APERCU:
        final = final.resize((W, H), Image.LANCZOS)
    final.save(chemin)

# ---------------------------------------------------------------- générique de fin (texte qui défile)
GENERIQUE = [
    ("titre", "Réalisation et montage"),
    ("signe", "Par Pequous et Maritchu"),
    ("blanc", 120),
    ("texte", "Nous tenions à remercier l’ensemble des invités pour ces merveilleux instants partagés aux côtés des mariés."),
    ("texte", "Nous espérons que ces quelques images vous auront permis de revivre cette magnifique journée et "
              "qu’elles retranscrivent au mieux les émotions, les rires et les souvenirs que nous avons créés ensemble."),
    ("texte", "Nous vous souhaitons à tous une vie remplie d’amour, de bonheur et de moments aussi précieux que "
              "ceux que nous avons vécus."),
    ("texte", "Et surtout, un immense merci à nos mariés pour leur accueil, leur joie de vivre et pour nous avoir "
              "permis d’être les témoins de leur amour."),
    ("texte", "Que cette belle aventure à deux ne cesse jamais de s’écrire."),
    ("texte", "Merci pour ces souvenirs qui resteront à jamais gravés dans nos cœurs."),
    ("blanc", 90),
    ("aime", "On vous aime."),
    ("blanc", 30),
    ("signe", "Pequous & Maritchu"),
]

def generique_png(chemin):
    """Dessine tout le générique sur une grande bande transparente ; renvoie (hauteur, y du dernier bloc)."""
    LIN, TERRA = (245, 241, 234, 255), (179, 105, 58, 255)
    f = lambda nom, t: ImageFont.truetype(f"{POL}/{nom}", t)
    styles = {"titre": (f("Fraunces-600.ttf", 64), 90), "signe": (f("Caveat-500.ttf", 84), 110),
              "texte": (f("OpenSans-400.ttf", 44), 70), "aime": (f("Fraunces-600-italique.ttf", 76), 100)}
    coeur = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 70)
    mesure = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    lignes, y = [], 0
    for genre, val in GENERIQUE:
        if genre == "blanc":
            y += val; continue
        police, pas = styles[genre]
        mots, cour = val.split(), ""
        morceaux = []
        for m in mots:  # retour à la ligne à 1200 px
            essai = (cour + " " + m).strip()
            if genre == "texte" and mesure.textlength(essai, font=police) > 1200:
                morceaux.append(cour); cour = m
            else:
                cour = essai
        morceaux.append(cour)
        for mo in morceaux:
            lignes.append((genre, mo, police, y)); y += pas
        if genre == "texte":
            y += 44
    dernier = lignes[-1][3]
    haut = y + 40
    img = Image.new("RGBA", (1920, haut), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for genre, mo, police, yy in lignes:
        l = d.textlength(mo, font=police)
        extra = 90 if genre == "aime" else 0
        x = (1920 - l - extra) / 2
        d.text((x, yy), mo, font=police, fill=LIN)
        if genre == "aime":
            d.text((x + l + 24, yy + 8), "\u2764", font=coeur, fill=TERRA)
    if APERCU:
        img = img.resize((W, round(haut * W / 1920)), Image.LANCZOS)
    img.save(chemin)
    k = W / 1920
    return img.size[1], dernier * k

# ---------------------------------------------------------------- assemblage
def main():
    os.makedirs(PLANS_DIR, exist_ok=True)
    mus, plans, voix, amb, sfx, total = construire()
    if "--plan" in sys.argv:
        for i, p in enumerate(plans):
            print(f"{i:3d} {p['debut']:7.2f} {p['duree']:5.2f} {p['bloc']:9s} {p['video']} {p['src']:.1f} {p['tr']}")
        for v in voix:
            print("voix", v)
        print("musique", [(round(a, 1), round(b, 1), round(c, 1)) for a, b, c in mus], "total", round(total, 1))
        return
    surimp = [dict(video=v, src=s0, duree=s1 - s0, debut=tf) for (v, s0, s1, tf, o) in voix if o.get("surimp")]
    with ThreadPoolExecutor(3) as ex:
        fichiers = list(ex.map(rendre, plans + surimp))
    fichiers, f_surimp = fichiers[:len(plans)], fichiers[len(plans):]
    print("plans rendus", flush=True)

    suf = "_ap" if APERCU else ""
    titre, fin = f"{TRAV}/titre2{suf}.png", f"{TRAV}/fin2{suf}.png"
    texte_png(titre, [([("Séverine ", "Fraunces-400.ttf", 118), ("&", "Caveat-500.ttf", 150),
                        (" Olivier", "Fraunces-400.ttf", 118)], 560),
                      ([("5  S E P T E M B R E  2 0 2 6", "OpenSans-400.ttf", 34)], 650)])
    texte_png(fin, [([("C'est toi, c'est moi, c'est ", "Fraunces-400-italique.ttf", 96),
                      ("nous.", "Caveat-500.ttf", 128)], 580)])

    carton = f"{TRAV}/bonus2{suf}.png"
    texte_png(carton, [([("Vous pensiez que c'était terminé ?", "Fraunces-400-italique.ttf", 84)], 500),
                       ([("Voici un petit supplément pour votre plaisir visuel", "Caveat-500.ttf", 100)], 640)])

    gen = f"{TRAV}/generique2{suf}.png"
    gen_h, gen_dernier = generique_png(gen)

    args = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error"]
    for f in fichiers:
        args += ["-i", f]
    n = len(fichiers)
    args += ["-loop", "1", "-i", titre, "-loop", "1", "-i", fin]
    for f in f_surimp:
        args += ["-i", f]
    fc = [f"[{i}:v]trim=duration={plans[i]['duree']:.3f},setpts=PTS-STARTPTS[p{i}]" for i in range(n)]
    prec = "[p0]"
    for i in range(1, n):
        typ, d, _ = TR[plans[i]["tr"]]
        fc.append(f"{prec}[p{i}]xfade=transition={typ}:duration={d:.3f}:offset={plans[i]['debut']:.3f}[x{i}]")
        prec = f"[x{i}]"
    fc.append(f"{prec}fade=t=in:st=0:d=1.5,fade=t=out:st={total - 3:.3f}:d=3[film0]")
    prec = "[film0]"
    for j, sp in enumerate(surimp):  # la vidéo de la personne qui parle, en transparence
        d = sp["duree"]
        fc.append(f"[{n + 2 + j}:v]trim=duration={d:.3f},format=rgba,colorchannelmixer=aa=0.7,"
                  f"fade=t=in:st=0:d=1.5:alpha=1,fade=t=out:st={d - 2.0:.3f}:d=2.0:alpha=1,"
                  f"setpts=PTS-STARTPTS+{sp['debut']:.3f}/TB[si{j}]")
        fc.append(f"{prec}[si{j}]overlay=0:0:eof_action=pass[fs{j}]")
        prec = f"[fs{j}]"
    fc.append(f"{prec}null[film]")
    t_fin0 = plans[-1]["debut"] + 2.0
    fc.append(f"[{n}:v]format=rgba,fade=t=in:st=1.8:d=1.5:alpha=1,fade=t=out:st=6.4:d=1.4:alpha=1,trim=0:8[ti]")
    fc.append(f"[{n + 1}:v]format=rgba,fade=t=in:st={t_fin0:.2f}:d=1.5:alpha=1,"
              f"fade=t=out:st={total - 2.6:.2f}:d=1.6:alpha=1,trim=0:{total:.2f}[tf]")
    fc.append(f"[film][ti]overlay=0:0:eof_action=pass[f1];[f1][tf]overlay=0:0:eof_action=pass,format=yuv420p,trim=duration={total:.3f}[v0]")

    # --- son ---
    k = n + 2 + len(surimp)
    etiq = []
    # musique : morceaux enchaînés en fondu
    m_lab = []
    for j, (f0, s, e) in enumerate(mus):
        s_ext = s - XF_MUS if j else s
        args += ["-ss", f"{max(0, s_ext):.3f}", "-t", f"{e - s_ext:.3f}", "-i", MUSIQUE]
        m_lab.append(f"[{k}:a]"); k += 1
    prec = m_lab[0]
    for j in range(1, len(m_lab)):
        fc.append(f"{prec}{m_lab[j]}acrossfade=d={XF_MUS}:c1=tri:c2=tri[mx{j}]")
        prec = f"[mx{j}]"
    expr = "1"
    for (v, s0, s1, tf, o) in voix:
        a, b2, r, bas = tf, tf + duree_piece(s0, s1, o), 0.7, o.get("duck", 0.16)
        expr = (f"if(between(t,{a - r:.2f},{b2 + r:.2f}),"
                f"max({bas},1-{1 - bas:.2f}*min(min((t-({a - r:.2f}))/{r},1),min(({b2 + r:.2f}-t)/{r},1))),{expr})")
    fc.append(f"{prec}aformat=channel_layouts=stereo,volume='{expr}':eval=frame,"
              f"afade=t=out:st={total - 5:.3f}:d=5[mu]")
    for j, (v, s0, s1, tf, o) in enumerate(voix):
        d = duree_piece(s0, s1, o)
        args += ["-ss", f"{s0:.3f}", "-t", f"{s1 - s0:.3f}", "-i", src(v)]
        sa = o.get("sauts")
        coupe = ("aselect='not(" + "+".join(f"between(t,{a - s0:.3f},{b - s0:.3f})" for a, b in sa) +
                 ")',asetpts=N/SR/TB," if sa else "")
        fc.append(f"[{k}:a]{coupe}aformat=channel_layouts=mono,highpass=f=90,lowpass=f=12000,afftdn=nf=-25,"
                  f"acompressor=threshold=-22dB:ratio=3:attack=10:release=200,"
                  f"loudnorm=I=-13:TP=-2:LRA=8,afade=t=in:d=0.08,afade=t=out:st={d - 0.15:.3f}:d=0.15,"
                  f"adelay={int(tf * 1000)}:all=1,apad[vo{j}]")
        etiq.append(f"[vo{j}]"); k += 1
    for j, (v, s0, s1, vol, tf) in enumerate(amb):
        d = s1 - s0
        args += ["-ss", f"{s0:.3f}", "-t", f"{d:.3f}", "-i", src(v)]
        fc.append(f"[{k}:a]aformat=channel_layouts=stereo,highpass=f=120,volume={vol},afade=t=in:d=0.5,"
                  f"afade=t=out:st={max(0.1, d - 0.8):.3f}:d=0.8,adelay={int(tf * 1000)}:all=1,apad[am{j}]")
        etiq.append(f"[am{j}]"); k += 1
    for j, (nom, tf) in enumerate(sfx):
        args += ["-i", SWOOSH]
        fc.append(f"[{k}:a]aformat=channel_layouts=stereo,volume=0.35,adelay={int(max(0, tf) * 1000)}:all=1,"
                  f"apad[sx{j}]")
        etiq.append(f"[sx{j}]"); k += 1
    fc.append(f"[mu]{''.join(etiq)}amix=inputs={1 + len(etiq)}:normalize=0:duration=first,"
              f"atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[a0]")
    # --- bonus : un texte, puis les coulisses avec leur son ---
    bd = duree(BONUS)
    args += ["-f", "lavfi", "-i", f"color=c=0x141816:s={W}x{H}:r={FPS}:d={CARTON}", "-loop", "1", "-t", f"{CARTON}",
             "-i", carton, "-i", BONUS]
    kc, kt, kb = k, k + 1, k + 2
    fc.append(f"[{kt}:v]format=rgba,fade=t=in:st=0.4:d=1.0:alpha=1,fade=t=out:st={CARTON - 1.2}:d=1.0:alpha=1[ct]")
    fc.append(f"[{kc}:v][ct]overlay=0:0,setsar=1,format=yuv420p[cv]")
    fc.append(f"[{kb}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1,"
              f"format=yuv420p,trim=duration={bd:.3f},setpts=PTS-STARTPTS,fade=t=in:d=0.6,"
              f"fade=t=out:st={bd - 1.5:.3f}:d=1.5[bv]")
    fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{CARTON}[ca]")
    fc.append(f"[{kb}:a]aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-1.5,"
              f"aformat=sample_rates=48000,atrim=0:{bd:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.4,"
              f"afade=t=out:st={bd - 1.5:.3f}:d=1.5[ba]")
    fc.append("[v0]setsar=1[v1];[a0]aformat=sample_rates=48000:channel_layouts=stereo[a1]")
    # --- générique qui défile, sur l'intro de la musique ---
    vit = 62 * H / 1080                          # pixels par seconde
    y_arret = H / 2 - 60 * H / 1080 - gen_dernier  # le dernier nom s'arrête au milieu de l'écran
    gd = (H - y_arret) / vit + 4.0
    kg0 = kb + 1
    args += ["-f", "lavfi", "-i", f"color=c=0x141816:s={W}x{H}:r={FPS}:d={gd:.3f}",
             "-loop", "1", "-t", f"{gd:.3f}", "-i", gen, "-t", f"{gd:.3f}", "-i", MUSIQUE]
    fc.append(f"[{kg0}:v][{kg0 + 1}:v]overlay=x=0:y='max({H}-t*{vit:.3f},{y_arret:.3f})':eval=frame,"
              f"setsar=1,format=yuv420p,fade=t=in:d=1.0,fade=t=out:st={gd - 1.8:.3f}:d=1.8[gv]")
    fc.append(f"[{kg0 + 2}:a]aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-1.5,aformat=sample_rates=48000,afade=t=in:d=1.5,"
              f"afade=t=out:st={gd - 3.5:.3f}:d=3.5[ga]")
    fc.append("[v1][a1][cv][ca][bv][ba][gv][ga]concat=n=4:v=1:a=1[v][a]")
    total_film, total = total, total + CARTON + bd + gd
    with open(f"{TRAV}/filtre2.txt", "w") as fh:
        fh.write(";\n".join(fc))
    sortie = (f"{TRAV}/apercu-mariage-v2.mp4" if APERCU
              else "Montage/Vidéos finies/2026-12-17-mariage-severine-olivier.mp4")
    args += ["-filter_complex_script", f"{TRAV}/filtre2.txt", "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}",
             "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast" if APERCU else "slow",
             "-crf", "23" if APERCU else "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
             "-movflags", "+faststart", sortie]
    subprocess.run(args, check=True)
    json.dump(plans, open(f"{TRAV}/timeline2.json", "w"), indent=1, ensure_ascii=False)
    print("OK", sortie, round(total, 2))

if __name__ == "__main__":
    main()
