# Exporte le montage du film (monter2.py) en fichier FCPXML 1.8, à importer dans DaVinci Resolve
# (Fichier > Importer > Timeline). Les médias pointent vers un dossier « à relier » : dans Resolve,
# clic droit sur les plans hors ligne > Relier les médias > choisir le dossier « Mariage Séverine et Olivier ».
# Usage (depuis la racine du dossier) : python "Montage/En cours/mariage-severine-olivier/resolve.py"
import math, os, shutil, subprocess, sys, zipfile
from fractions import Fraction
from urllib.parse import quote
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import monter2 as m

SORTIE = f"{m.TRAV}/Pour DaVinci Resolve"
BASE = "file:///A%20relier/" + quote("Mariage Séverine et Olivier")  # chemin fictif, relié dans Resolve
FPS = m.FPS


def chemin_relatif(f):
    """Chemin du média par rapport au dossier du mariage (ou nom seul pour les fichiers du dossier Resolve)."""
    if f.startswith(m.BRUT + "/"):
        return f[len(m.BRUT) + 1:]
    return "Pour DaVinci Resolve/" + os.path.basename(f)


def sonde(f):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                                   "stream=codec_type,r_frame_rate,width,height,sample_rate,channels:format=duration",
                                   "-of", "default=nw=1", f], text=True)
    info = {"video": False, "audio": False}
    for ligne in out.splitlines():
        k, _, v = ligne.partition("=")
        if k == "codec_type":
            info[v] = True
        elif k in ("r_frame_rate", "width", "height", "sample_rate", "channels", "duration") and v not in ("N/A", "0/0"):
            info.setdefault(k, v)
    return info


def t(x, fps=FPS):
    """Temps en secondes -> temps FCPXML aligné sur les images (fps rationnel)."""
    fps = Fraction(fps)
    n = round(Fraction(x).limit_denominator(100000) * fps)
    v = Fraction(n) / fps
    return f"{v.numerator}/{v.denominator}s" if v.denominator != 1 else f"{v.numerator}s"


class Ressources:
    def __init__(self):
        self.formats, self.assets, self.lignes = {}, {}, []

    def format(self, fps, w, h, image=False):
        cle = ("img", w, h) if image else (str(fps), w, h)
        if cle not in self.formats:
            fid = f"f{len(self.formats) + 1}"
            self.formats[cle] = fid
            if image:
                self.lignes.append(f'<format id="{fid}" name="FFVideoFormatRateUndefined" width="{w}" height="{h}"/>')
            else:
                fd = 1 / Fraction(fps)
                self.lignes.append(f'<format id="{fid}" frameDuration="{fd.numerator}/{fd.denominator}s" '
                                   f'width="{w}" height="{h}"/>')
        return self.formats[cle]

    def asset(self, f):
        if f in self.assets:
            return self.assets[f]
        aid = f"a{len(self.assets) + 1}"
        info = sonde(f)
        nom = os.path.splitext(os.path.basename(f))[0]
        image = f.lower().endswith(".png")
        fps = Fraction(info.get("r_frame_rate", "25/1")) if info["video"] and not image else Fraction(FPS)
        attrs = [f'id="{aid}"', f'name="{escape(nom, {chr(34): "&quot;"})}"', 'start="0s"',
                 f'src="{BASE}/{quote(chemin_relatif(f))}"']
        if image:
            attrs += ['duration="0s"', 'hasVideo="1"',
                      f'format="{self.format(None, int(info["width"]), int(info["height"]), image=True)}"']
        else:
            attrs.append(f'duration="{t(float(info["duration"]), fps)}"')
            if info["video"]:
                attrs += ['hasVideo="1"', f'format="{self.format(fps, int(info["width"]), int(info["height"]))}"']
            if info["audio"]:
                attrs += ['hasAudio="1"', 'audioSources="1"', f'audioChannels="{info.get("channels", 2)}"',
                          f'audioRate="{info.get("sample_rate", 48000)}"']
        self.lignes.append(f"<asset {' '.join(attrs)}/>")
        self.assets[f] = (aid, fps, nom, image)
        return self.assets[f]


def main():
    os.makedirs(SORTIE, exist_ok=True)
    mus, plans, voix, amb, sfx, total = m.construire()
    R = Ressources()
    fmt_seq = R.format(FPS, 1920, 1080)
    q = lambda x: round(x * FPS) / FPS

    # --- images (titres, textes) : copiées dans le dossier Resolve ---
    for nom in ("titre2.png", "fin2.png", "bonus2.png", "generique2.png"):
        if not os.path.exists(f"{m.TRAV}/{nom}"):
            sys.exit(f"Il manque {nom} : lance d'abord le rendu final (monter2.py).")
        shutil.copy(f"{m.TRAV}/{nom}", f"{SORTIE}/{nom}")
    shutil.copy(m.LUT, f"{SORTIE}/{os.path.basename(m.LUT)}")
    shutil.copy(m.SWOOSH, f"{SORTIE}/swoosh.mp3")
    img = lambda n: f"{SORTIE}/{n}"

    # --- vidéo : plans coupés au milieu de chaque fondu, transitions par-dessus ---
    coupes = [0.0] + [q(p["debut"] + m.TR[p["tr"]][1] / 2) for p in plans[1:]]
    fin_film = q(total)
    coupes.append(fin_film)
    histoire = []
    for i, p in enumerate(plans):
        f = m.src(p["video"])
        aid, fps, nom, _ = R.asset(f)
        c0, c1 = coupes[i], coupes[i + 1]
        debut_src = p["src"] + (c0 - p["debut"])
        if i:
            typ, d, _ = m.TR[p["tr"]]
            if d >= 0.2:
                nom_tr = {"fadeblack": "Dissolve", "fadewhite": "Dissolve"}.get(typ, "Cross Dissolve")
                histoire.append(f'<transition name="{nom_tr}" offset="{t(c0 - d / 2)}" duration="{t(d)}"/>')
        histoire.append(f'<asset-clip ref="{aid}" name="{escape(nom)}" offset="{t(c0)}" start="{t(debut_src, fps)}" '
                        f'duration="{t(c1 - c0)}" srcEnable="video" tcFormat="NDF"/>')

    # --- après le film : texte du supplément, coulisses, générique ---
    t_carton = fin_film
    t_bonus = q(t_carton + m.CARTON)
    bonus_d = q(m.duree(m.BONUS))
    t_gen = t_bonus + bonus_d
    _, dernier = m.generique_png(img("generique2.png"))  # même calcul que monter2.py
    y_arret = 1080 / 2 - 60 - dernier
    gen_d = q((1080 - y_arret) / 62 + 4.0)
    fin_tout = t_gen + gen_d
    aid, fps, nom, _ = R.asset(m.BONUS)
    histoire.append(f'<gap name="Texte du supplément" offset="{t(t_carton)}" start="0s" duration="{t(t_bonus - t_carton)}"/>')
    histoire.append(f'<asset-clip ref="{aid}" name="Coulisses" offset="{t(t_bonus)}" start="0s" '
                    f'duration="{t(bonus_d)}" tcFormat="NDF"/>')
    histoire.append(f'<gap name="Générique" offset="{t(t_gen)}" start="0s" duration="{t(gen_d)}"/>')

    connectes = []
    # --- textes en images, piste vidéo 2 ---
    for n, a, b in (("titre2.png", 1.8, 8.0), ("fin2.png", plans[-1]["debut"] + 2.0, fin_film),
                    ("bonus2.png", t_carton, t_bonus), ("generique2.png", t_gen, fin_tout)):
        aid, _, nom, _ = R.asset(img(n))
        connectes.append(f'<video ref="{aid}" name="{nom}" lane="2" offset="{t(a)}" start="0s" duration="{t(b - a)}"/>')

    # --- voix (piste son 1), en morceaux quand un passage est retiré ---
    for (v, s0, s1, tf, o) in voix:
        f = m.src(v)
        aid, fps, nom, _ = R.asset(f)
        bouts, cur = [], s0
        for a, b in sorted(o.get("sauts", [])):
            bouts.append((cur, a)); cur = b
        bouts.append((cur, s1))
        pos = tf
        for a, b in bouts:
            connectes.append(f'<asset-clip ref="{aid}" name="Voix {nom}" lane="-1" offset="{t(pos)}" '
                             f'start="{t(a, fps)}" duration="{t(b - a)}" srcEnable="audio" tcFormat="NDF"/>')
            pos += b - a
    # surimpression d'Olivier au début (piste vidéo 3, à mettre en opacité ~70 % dans Resolve)
    for (v, s0, s1, tf, o) in voix:
        if o.get("surimp"):
            aid, fps, nom, _ = R.asset(m.src(v))
            connectes.append(f'<asset-clip ref="{aid}" name="Surimpression {nom}" lane="3" offset="{t(tf)}" '
                             f'start="{t(s0, fps)}" duration="{t(s1 - s0)}" srcEnable="video" tcFormat="NDF"/>')

    # --- ambiances (piste son 2) et bruitages (piste son 3) ---
    for (v, s0, s1, vol, tf) in amb:
        aid, fps, nom, _ = R.asset(m.src(v))
        db = 20 * math.log10(vol)
        connectes.append(f'<asset-clip ref="{aid}" name="Ambiance {nom}" lane="-2" offset="{t(tf)}" '
                         f'start="{t(s0, fps)}" duration="{t(s1 - s0)}" srcEnable="audio" tcFormat="NDF">'
                         f'<adjust-volume amount="{db:.1f}dB"/></asset-clip>')
    aid_sw, _, _, _ = R.asset(f"{SORTIE}/swoosh.mp3")
    sw_d = q(m.duree(m.SWOOSH))
    for (_, tf) in sfx:
        connectes.append(f'<asset-clip ref="{aid_sw}" name="Swoosh" lane="-3" offset="{t(max(0, tf))}" start="0s" '
                         f'duration="{t(sw_d)}"><adjust-volume amount="-9.1dB"/></asset-clip>')

    # --- musique (pistes son 4 et 5 en alternance, pour les fondus enchaînés) ---
    aid_m, _, _, _ = R.asset(m.MUSIQUE)
    for j, (f0, s, e) in enumerate(mus):
        s_ext = s - m.XF_MUS if j else s
        a = f0 - (s - s_ext)
        connectes.append(f'<asset-clip ref="{aid_m}" name="Musique {j + 1}" lane="{-4 - j % 2}" offset="{t(a)}" '
                         f'start="{t(s_ext)}" duration="{t(e - s_ext)}"/>')
    connectes.append(f'<asset-clip ref="{aid_m}" name="Musique du générique" lane="-4" offset="{t(t_gen)}" '
                     f'start="0s" duration="{t(gen_d)}"/>')

    xml = ['<?xml version="1.0" encoding="UTF-8"?>', "<!DOCTYPE fcpxml>", '<fcpxml version="1.8">', "<resources>",
           *R.lignes, "</resources>", "<library>", '<event name="Mariage Séverine et Olivier">',
           '<project name="Film mariage Séverine et Olivier">',
           f'<sequence format="{fmt_seq}" duration="{t(fin_tout)}" tcStart="0s" tcFormat="NDF" '
           'audioLayout="stereo" audioRate="48k">', "<spine>",
           f'<gap name="Film" offset="0s" start="0s" duration="{t(fin_tout)}">',
           '<spine lane="1" offset="0s">', *histoire, "</spine>", *connectes,
           "</gap>", "</spine>", "</sequence>", "</project>", "</event>", "</library>", "</fcpxml>"]
    chemin = f"{SORTIE}/Film mariage Séverine et Olivier.fcpxml"
    with open(chemin, "w", encoding="utf-8") as fh:
        fh.write("\n".join(xml))
    with open(f"{SORTIE}/À lire.txt", "w", encoding="utf-8") as fh:
        fh.write(LISEZMOI)
    zipp = f"{m.TRAV}/Pour DaVinci Resolve.zip"
    with zipfile.ZipFile(zipp, "w", zipfile.ZIP_DEFLATED) as z:
        for n in sorted(os.listdir(SORTIE)):
            z.write(f"{SORTIE}/{n}", f"Pour DaVinci Resolve/{n}")
    print("OK", chemin, len(plans), "plans", round(fin_tout, 1), "s")


LISEZMOI = """Ouvrir le film dans DaVinci Resolve

1. Mets ce dossier « Pour DaVinci Resolve » DANS ton dossier « Mariage Séverine et Olivier »
   (celui qui contient tes vidéos MVI_..., les dossiers drone, musique et ajouts).
2. Dans DaVinci Resolve : Fichier > Importer > Timeline, puis choisis
   « Film mariage Séverine et Olivier.fcpxml ».
3. Les plans apparaissent en rouge (hors ligne) : sélectionne-les tous dans le Media Pool,
   clic droit > Relier les médias (Relink), puis choisis ton dossier « Mariage Séverine et Olivier ».

Les pistes :
- Vidéo 1 : le film, plan par plan, avec les fondus.
- Vidéo 2 : les textes (titre, « C'est toi, c'est moi, c'est nous. », supplément, générique).
- Vidéo 3 : Olivier en surimpression au début (mets son opacité à 70 %).
- Son 1 : les voix. Son 2 : les ambiances. Son 3 : les bruitages. Son 4 et 5 : la musique.

À refaire dans Resolve (ça ne passe pas tout seul) :
- les couleurs : applique le fichier boheme-sauge-dore.cube (LUT) sur tous les plans ;
- la stabilisation des plans qui bougent ;
- le ralenti des plans drone (vitesse 83 %) ;
- la baisse de la musique sous les voix, et les fondus de la musique ;
- l'apparition en fondu des textes et le défilement du générique.
"""

if __name__ == "__main__":
    main()
