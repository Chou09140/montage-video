"""Fabrique les carrousels et les stories Instagram de la cliente, dans SA direction artistique (Pillow).

Usage : ~/studio-outils/python/bin/python -I fabriquer.py <contenu.json> [--sortie <dossier>] [--reperes] [--planche <image.png>]
                               [--da <da.json ou style.json>] [--polices <dossier des .ttf>]
  Sans --da : sa DA (Direction artistique/ma-da.json, sinon le style.json du kit Montage).
  Sans --polices : ~/studio-outils/polices (et les polices du kit Montage).
  --reperes   dessine en pointillés la place des stickers Instagram (sondage, question…) : pour l'aperçu
              seulement, jamais dans les images à poster.
  --planche   en plus, une image qui montre tout le carrousel (ou tout le set) d'un coup.
Les images sortent dans <sortie>/slide-01.png… (carrousel) ou story-01.png… (stories).

contenu.json :
  {"format": "carrousel" | "stories", "taille": "4:5" | "3:4", "photos": "<dossier des photos>",
   "slides": [ {"modele": …, …}, … ]}
Modèles du carrousel (1080 × 1350, ou 1080 × 1440 en 3:4), chacun avec plusieurs dispositions :
  texte    fond (fond|doux|fonce), titre, texte, petit, bouton, grand (couverture), place (haut|centre|bas)
           disposition : classique (aligné à gauche) | centre (centré) | liste (titre + "points": [...] numérotés)
                         | encadre (le texte dans une carte de l'autre couleur claire)
  photo    photo, cadrage [x, y], titre, texte, petit, bouton
           disposition : carte (photo arrondie en haut) | plein (photo plein cadre + voile foncé)
                         | moitie (photo bord à bord sur une moitié, "cote": "haut"|"bas") | cercle (portrait rond, texte centré)
           en plein : "zone": "haut" met le texte (et le voile) en haut, pour laisser voir le bas de la photo
  chiffre  chiffre + titre + texte, OU citation + auteur ; fond
  messages titre, "messages": [{"de": "moi"|"elle", "texte": "…", "nom": "Julie"}] : une conversation en bulles ; fond
  note     titre, "note": "…" : une note sur papier blanc avec un scotch, un peu penchée ("angle") ; fond
  ella     photo plein cadre désaturée + titre énorme + interface iPhone / Instagram en stickers (texte sélectionné,
           menu Copier, boutons en verre, carte blanche…) : "look": "selection" | "objet" | "geant" (détail dans ella.py)
Pour toutes : "annotation": "sauf que…" = un petit mot écrit à la main (police Caveat, ou "manuscrite" de sa DA),
  placé en bas (ou "annotationX", "annotationY", "annotationAngle", "annotationCote": "droite").
"style" (en haut du contenu) : "moderne" (par défaut : très grands titres serrés, italique de couleur, numéro en
  pastille, « Glisse » partout) ou "doux" (plus éditorial). fond peut aussi être "accent" (fond de sa couleur forte).
{mot} = surlignage doux (couleur douce, texte normal), en plus de [mot] (couleur d'accent).
Modèles des stories (1080 × 1920) (+ messages, note ; "etiquette": "MON HISTOIRE · 2/7" au-dessus du titre) :
  photo        photo, cadrage, titre, texte, petit ; disposition : voile (plein écran + voile foncé, "zone": "haut"|"bas")
               | cadre (photo nette dans une carte, texte dessous, "fond")
  uni          fond (doux|fonce|fond), titre, texte, petit ; disposition : classique | centre | liste ("points")
  interaction  fond, titre, texte, puis sticker (sondage|question|quiz : place laissée vide) ou motcle (« APP »)
Écriture des textes : [mot] = surligné couleur d'accent, *mot* = police d'accent en italique,
un point final au titre = le point couleur d'accent. (entre parenthèses) dans « petit ».

da.json : {"marque": "…", "couleurs": {fond, doux, fonce, accent, surAccent, nuance},
           "polices": {titre, texte, accent}, "graisseTitre": 800}
Un style.json du kit Montage (skill mon-style) est lu aussi : on reprend sa DA telle quelle.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

L = 1080
TAILLES = {"4:5": 1350, "3:4": 1440}
H_STORY = 1920

# Deux styles visuels, toujours dans SA DA. « moderne » (par défaut) : très grands titres serrés, mot en italique de
# couleur, surlignage sur les titres, numéro en pastille, « Glisse → » sur chaque slide, fonds de couleur francs.
# « doux » : plus éditorial, titres plus petits et aérés.
STYLES_VISUELS = {
    "moderne": {"titre": 1.42, "titre_story": 1.3, "texte": 1.22, "suivi": -0.035, "interligne": 0.98,
                "rayon": 0.08, "badge": True, "glisse_partout": True, "italique_couleur": True},
    "doux": {"titre": 1.0, "titre_story": 1.0, "texte": 1.0, "suivi": 0.0, "interligne": 1.08,
             "rayon": 0.16, "badge": False, "glisse_partout": False, "italique_couleur": False},
}
REG = dict(STYLES_VISUELS["moderne"])


def regler(style):
    REG.clear()
    REG.update(STYLES_VISUELS.get(style or "moderne", STYLES_VISUELS["moderne"]))


# ------------------------------------------------------------------ sa DA
def charger_da(chemin):
    d = json.loads(Path(chemin).read_text(encoding="utf-8"))
    if "noir" in d.get("couleurs", {}):  # style.json du kit Montage
        c, p = d["couleurs"], d["polices"]
        d = {"marque": (d.get("marque") or {}).get("nom", ""),
             "couleurs": {"fond": c["blanc"], "doux": c.get("doux", c["grisFond"]), "fonce": c["noir"],
                          "accent": c["accent"], "surAccent": c.get("surAccent", "#FFFFFF"),
                          "nuance": c.get("grisDiscret", c["noir"])},
             "polices": {"titre": p["titre"], "texte": p["texte"], "accent": p.get("accentSerif", p["titre"])}}
    return d


class Polices:
    """Retrouve les fichiers .ttf téléchargés (« Poppins-600.ttf », « PlayfairDisplay-500-italique.ttf »)."""

    def __init__(self, dossiers, da):
        self.dossiers = [Path(d) for d in ([dossiers] if isinstance(dossiers, (str, Path)) else dossiers)]
        self.familles = da["polices"]
        self.graisse_titre = da.get("graisseTitre", 800)
        self.cache = {}

    def fichier(self, famille, graisse, italique=False):
        nom = re.sub(r"[^A-Za-z0-9]", "", famille)
        suffixe = "-italique" if italique else ""
        dispo = []
        for f in (f for d in self.dossiers if d.is_dir() for f in d.glob(f"{nom}-*.ttf")):
            m = re.fullmatch(rf"{nom}-(\d+){suffixe}\.ttf", f.name)
            if m:
                dispo.append((abs(int(m.group(1)) - graisse), f))
        if not dispo:
            if italique:  # pas d'italique pour cette police : on garde la droite
                return self.fichier(famille, graisse)
            raise SystemExit(f"Police « {famille} » introuvable : la télécharger d'abord (polices.py).")
        return min(dispo)[1]

    def get(self, role, taille, graisse=None, italique=False):
        if role == "manuscrite":  # les annotations « à la main » : Caveat si sa DA n'en a pas
            try:
                return self.get("_manuscrite", taille, graisse or 500)
            except SystemExit:
                return self.get("accent", taille, 400, True)
        famille = (self.familles.get("manuscrite") or "Caveat") if role == "_manuscrite" else (self.familles.get(role) or self.familles["titre"])
        g = graisse or (self.graisse_titre if role == "titre" else 400)
        cle = (famille, g, italique, taille)
        if cle not in self.cache:
            self.cache[cle] = ImageFont.truetype(str(self.fichier(famille, g, italique)), taille)
        return self.cache[cle]


# ------------------------------------------------------------------ les blocs de texte
def insecables(texte):
    """Espaces insécables du français : « mot », mot ?, mot : … ne se séparent jamais en fin de ligne."""
    # les emojis ne s'affichent pas avec les polices de sa DA : on les retire des images (ils restent dans la légende)
    texte = re.sub(r" ?[\u2600-\u27BF\uFE0F\U0001F000-\U0001FAFF]+", "", texte)
    texte = re.sub(r"« ", "«\u00a0", texte)
    return re.sub(r" ([»?!:;%])", "\u00a0\\1", texte)


def morceaux(texte):
    """Découpe en mots : (mot, style, surligné (0, 1 = accent, 2 = doux), collé au mot d'avant)."""
    texte = insecables(texte)
    # un retour à la ligne voulu (« \n ») devient un mot spécial « \x00 » : la ligne se coupe là
    texte = re.sub(r"[ \t]*\r?\n[ \t]*", " \x00 ", texte)
    sortie, espace_avant = [], True
    for bloc in re.split(r"(\[.+?\]|\{.+?\}|\*.+?\*)", texte):
        if not bloc:
            continue
        surligne = 1 if bloc.startswith("[") else (2 if bloc.startswith("{") else 0)
        accent = bloc.startswith("*")
        contenu = bloc[1:-1] if (surligne or accent) else bloc
        if surligne and contenu.count(" ") < 6:  # « [à chaque fois] » reste sur une seule ligne
            contenu = contenu.replace(" ", "\u00a0")
        style = "accent" if accent else ("fort" if surligne else "normal")
        mots = contenu.split(" ")
        for i, mot in enumerate(mots):
            if mot == "":
                espace_avant = True
                continue
            if mot == "\x00":
                sortie.append((mot, "normal", 0, False))
                espace_avant = True
                continue
            sortie.append((mot, style, surligne, bool(sortie) and not espace_avant))
            espace_avant = i < len(mots) - 1
    return sortie


class Bloc:
    """Un titre, un texte ou un petit mot, coupé en lignes pour tenir dans `largeur`."""

    def __init__(self, texte, genre, taille, largeur, pol, interligne=None, point_final=False):
        self.genre, self.taille = genre, taille
        if genre == "titre":
            normal = pol.get("titre", taille)
            accent = pol.get("accent", taille, pol.graisse_titre if pol.familles.get("accent") == pol.familles["titre"] else 500, True)
            self.st = {"normal": normal, "fort": normal, "accent": accent}
            interligne = interligne or REG["interligne"]
        elif genre == "texte":
            self.st = {"normal": pol.get("texte", taille, 400), "fort": pol.get("texte", taille, 600),
                       "accent": pol.get("accent", taille, 500, True)}
            interligne = interligne or 1.42
        else:  # petit : les parenthèses, en italique
            f = pol.get("accent", taille, 400, True)
            self.st = {"normal": f, "fort": f, "accent": f}
            interligne = interligne or 1.32
        self.interligne = taille * interligne
        self.suivi = REG["suivi"] * taille if genre == "titre" else 0  # titres serrés (style moderne)
        self.point = point_final and texte.endswith(".") and not texte.endswith("..")
        if self.point:
            texte = texte[:-1]
        groupes = []  # les mots collés (« l'*étranger* », « [Adèle], ») passent à la ligne ensemble
        for mot, style, surl, colle in morceaux(texte):
            if colle and groupes:
                groupes[-1].append((mot, style, surl))
            else:
                groupes.append([(mot, style, surl)])
        espace = self.st["normal"].getlength(" ")
        jeu = taille * 0.22  # place pour la pastille, qu'elle ne touche pas les mots voisins
        self.lignes, ligne, x = [], [], 0
        for groupe in groupes:
            if groupe[0][0] == "\x00":  # retour à la ligne voulu
                self.lignes.append(ligne)
                ligne, x = [], 0
                continue
            ws = [self.mesure(m, s) for m, s, _ in groupe]
            avant = espace if ligne else 0
            if ligne and groupe[0][2] != ligne[-1][3]:  # de la place seulement à l'entrée et à la sortie d'une pastille
                avant += jeu
            if ligne and x + avant + sum(ws) > largeur:
                self.lignes.append(ligne)
                ligne, x, avant = [], 0, 0
            x += avant
            for k, ((mot, style, surl), w) in enumerate(zip(groupe, ws)):
                if k and surl != groupe[k - 1][2]:  # « [mot]. » : le point sort de la pastille
                    x += jeu
                ligne.append((x, mot, style, surl, w))
                x += w
        self.lignes.append(ligne)
        self.hauteur = self.interligne * len(self.lignes)
        self.largeur = max((l[-1][0] + l[-1][4] for l in self.lignes if l), default=0)
        self.deborde = self.largeur > largeur + 1  # un mot trop long pour la ligne : il faut réduire

    def mesure(self, mot, style):
        mot = mot.replace("\u00a0", " ")  # l'espace insécable s'écrit comme une espace normale (certaines polices la font trop large)
        f = self.st[style]
        return f.getlength(mot) + (self.suivi * (len(mot) - 1) if style != "accent" else 0)

    def ecrire(self, d, x, base, mot, style, couleur):
        mot = mot.replace("\u00a0", " ")
        f = self.st[style]
        if not self.suivi or style == "accent":
            d.text((x, base), mot, font=f, fill=couleur, anchor="ls")
            return
        for i, ch in enumerate(mot):  # lettre par lettre, plus serrées
            d.text((x + f.getlength(mot[:i]) + self.suivi * i, base), ch, font=f, fill=couleur, anchor="ls")

    def dessiner(self, d, x0, y, couleur, c, centre=None):
        """c : les couleurs de la slide (accent, surAccent). centre : largeur dans laquelle centrer chaque ligne."""
        depart = x0
        for n, ligne in enumerate(self.lignes):
            base = y + self.interligne * 0.78
            if centre and ligne:
                lw = ligne[-1][0] + ligne[-1][4] + (self.taille * 0.3 if self.point and n == len(self.lignes) - 1 else 0)
                x0 = depart + (centre - lw) / 2
            # une seule pastille pour les mots surlignés qui se suivent (« [à chaque fois] »)
            pastilles = []
            for i, (x, mot, style, surl, w) in enumerate(ligne):
                if surl and i and ligne[i - 1][3] == surl and pastilles:
                    pastilles[-1][1] = x + w
                elif surl:
                    pastilles.append([x, x + w, surl])
            pad = self.taille * 0.18
            for xa, xb, sorte in pastilles:
                d.rounded_rectangle([x0 + xa - pad, base - self.taille * 0.86, x0 + xb + pad, base + self.taille * 0.22],
                                    max(4, int(self.taille * REG["rayon"])), fill=c["accent"] if sorte == 1 else c["doux_pill"])
            for x, mot, style, surl, w in ligne:
                teinte = c["surAccent"] if surl == 1 else (c.get("italique", couleur) if style == "accent" and self.genre == "titre" else couleur)
                self.ecrire(d, x0 + x, base, mot, style, teinte)
            if self.point and n == len(self.lignes) - 1 and ligne:
                x, mot, style, surl, w = ligne[-1]
                r = self.taille * 0.11
                cx = x0 + x + w + r + self.taille * (0.3 if surl else 0.06)
                d.ellipse([cx - r, base - 2 * r, cx + r, base], fill=c["accent"])
            y += self.interligne


def blocs_qui_rentrent(s, largeur, hauteur_max, pol, tailles, point=True, story=False):
    """Titre, texte et petit à la plus grande taille qui rentre (on réduit pas à pas)."""
    t_titre, t_texte, t_petit = tailles
    t_titre *= REG["titre_story" if story else "titre"]
    t_texte *= REG["texte"]
    t_petit *= REG["texte"]
    for k in [1 - i * 0.05 for i in range(14)]:
        blocs = []
        if s.get("titre"):
            blocs.append(Bloc(s["titre"], "titre", int(t_titre * k), largeur, pol, point_final=point))
        if s.get("texte"):
            blocs.append(Bloc(s["texte"], "texte", int(t_texte * max(k, 0.85)), largeur, pol))
        if s.get("petit"):
            blocs.append(Bloc(s["petit"], "petit", int(t_petit * max(k, 0.85)), largeur, pol))
        if hauteur_pile(blocs) <= hauteur_max and not any(b.deborde for b in blocs):
            break
    return blocs


ECART = {"titre": 34, "texte": 26, "petit": 0}


def hauteur_pile(blocs):
    return sum(b.hauteur for b in blocs) + sum(ECART[b.genre] for b in blocs[:-1])


def dessiner_pile(d, blocs, x, y, couleurs, centre=None):
    """couleurs : {"titre", "texte", "petit"} + accent, surAccent. centre : largeur dans laquelle centrer."""
    for i, b in enumerate(blocs):
        b.dessiner(d, x, y, couleurs[b.genre], couleurs, centre)
        y += b.hauteur + (ECART[b.genre] if i < len(blocs) - 1 else 0)
    return y


def blocs_liste(points, largeur, pol, taille):
    return [Bloc(t, "texte", taille, largeur - taille * 2.2, pol) for t in points]


def hauteur_liste(blocs, ecart=30):
    return sum(max(b.hauteur, b.taille * 1.5) for b in blocs) + ecart * (len(blocs) - 1)


def dessiner_liste(d, blocs, x, y, pol, c, ecart=30):
    """Une liste numérotée : une pastille de la couleur d'accent avec le numéro, le texte à côté."""
    for i, b in enumerate(blocs, 1):
        r = b.taille * 0.72
        cy = y + b.interligne * 0.78 - b.taille * 0.34
        d.ellipse([x, cy - r, x + 2 * r, cy + r], fill=c["accent"])
        d.text((x + r, cy), str(i), font=pol.get("texte", int(b.taille * 0.8), 600), fill=c["surAccent"], anchor="mm")
        b.dessiner(d, x + b.taille * 2.2, y, c["texte"], c)
        y += max(b.hauteur, b.taille * 1.5) + ecart
    return y - ecart


def coller_arrondi(img, p, xy, rayon):
    masque = Image.new("L", p.size, 0)
    if rayon == "cercle":
        ImageDraw.Draw(masque).ellipse([0, 0, p.size[0] - 1, p.size[1] - 1], fill=255)
    else:
        ImageDraw.Draw(masque).rounded_rectangle([0, 0, p.size[0] - 1, p.size[1] - 1], rayon, fill=255)
    img.paste(p, xy, masque)


def carte_contraste(fond):
    """La couleur d'un encadré posé sur ce fond."""
    return {"fond": "doux", "doux": "fond", "fonce": "fond"}[fond]


# ------------------------------------------------------------------ couleurs d'une slide
def rgba(hexa, alpha=255):
    h = hexa.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def teintes(da, fond):
    """Les couleurs du texte selon le fond : foncé sur clair, clair sur foncé ou sur photo."""
    c = da["couleurs"]
    sur = c.get("surAccent", "#FFFFFF")
    base = {"accent": c["accent"], "surAccent": sur}
    couleur_it = REG["italique_couleur"]
    if fond == "accent":  # fond franc de sa couleur d'accent : pastilles et bouton passent en foncé
        return {"fond": c["accent"], "titre": sur, "texte": rgba(sur, 235), "petit": rgba(sur, 210),
                "discret": rgba(sur, 190), "accent": c["fonce"], "surAccent": c["fond"], "bouton": c["fonce"],
                "italique": c["doux"] if couleur_it else sur, "doux_pill": rgba(c["fond"], 70)}
    if fond in ("fonce", "photo"):
        return {**base, "fond": c["fonce"], "titre": c["fond"], "texte": rgba(c["fond"], 225),
                "petit": rgba(c["fond"], 200), "discret": rgba(c["fond"], 160), "bouton": c["accent"],
                "italique": c["doux"] if couleur_it else c["fond"], "doux_pill": rgba(c["fond"], 50)}
    return {**base, "fond": c[fond], "titre": c["fonce"], "texte": c["fonce"], "petit": c["nuance"],
            "discret": c["nuance"], "bouton": c["accent"], "italique": c["accent"] if couleur_it else c["fonce"],
            "doux_pill": c["doux"] if fond == "fond" else rgba(c["accent"], 60)}


def photo(chemin, taille, cadrage=(0.5, 0.5)):
    return ImageOps.fit(ImageOps.exif_transpose(Image.open(chemin)).convert("RGB"), taille, Image.LANCZOS,
                        centering=tuple(cadrage))


def voile(img, couleur, opacites):
    """Voile coloré dont l'opacité varie de haut en bas (une valeur par ligne)."""
    w, h = img.size
    masque = Image.new("L", (1, len(opacites)))
    masque.putdata([max(0, min(255, int(o * 255))) for o in opacites])
    img.paste(Image.new("RGB", (w, h), couleur), (0, 0), masque.resize((w, h)))


def bouton(d, x, y, texte, pol, c, taille=34):
    f = pol.get("texte", taille, 600)
    w = f.getlength(texte)
    h = taille * 2.1
    d.rounded_rectangle([x, y, x + w + taille * 1.6, y + h], int(h / 2), fill=c["bouton"])
    d.text((x + taille * 0.8, y + h / 2), texte, font=f, fill=c["surAccent"], anchor="lm")
    return h


def espace_lettres(d, x, y, texte, f, couleur, suivi, anchor="ls", droite=False):
    largeurs = [f.getlength(ch) for ch in texte]
    total = sum(largeurs) + suivi * (len(texte) - 1)
    if droite:
        x -= total
    for ch, w in zip(texte, largeurs):
        d.text((x, y), ch, font=f, fill=couleur, anchor=anchor)
        x += w + suivi


# ------------------------------------------------------------------ carrousel
M = 96  # marge


def entete(d, da, pol, c, numero, total, y=92):
    if total <= 1:  # une slide seule (exemple de la planche) : juste la marque, pas de « 1/1 »
        espace_lettres(d, M, y, (da.get("marque") or "").upper(), pol.get("texte", 26, 600), c["discret"], 3.5)
        return
    if REG["badge"]:  # la marque en capitales, le numéro dans une pastille
        f = pol.get("texte", 26, 600)
        espace_lettres(d, M, y, (da.get("marque") or "").upper(), f, c["titre"], 3.5)
        t = f"{numero}/{total}"
        w = f.getlength(t) + 2 * len(t)
        d.rounded_rectangle([L - M - w - 44, y - 38, L - M, y + 14], 26, fill=c["accent"])
        espace_lettres(d, L - M - w - 22, y - 1, t, f, c["surAccent"], 2)
        return
    f = pol.get("texte", 24, 500)
    espace_lettres(d, M, y, (da.get("marque") or "").upper(), f, c["discret"], 3.2)
    espace_lettres(d, L - M, y, f"{numero}/{total}", f, c["discret"], 2, droite=True)


def pied(img, pol, c, H, numero, total):
    """« Glisse → » : sur chaque slide sauf la dernière (moderne), ou sur la couverture seulement (doux)."""
    if total < 2 or numero == total or (numero > 1 and not REG["glisse_partout"]):
        return
    d = ImageDraw.Draw(img, "RGBA")
    y = H - 88
    couleur = c["titre"] if REG["glisse_partout"] else c["discret"]
    f = pol.get("texte", 28 if REG["glisse_partout"] else 26, 600 if REG["glisse_partout"] else 500)
    d.line([(L - M - 40, y - 9), (L - M, y - 9)], fill=couleur, width=3)
    d.line([(L - M - 12, y - 19), (L - M, y - 9), (L - M - 12, y + 1)], fill=couleur, width=3, joint="curve")
    if REG["glisse_partout"]:
        espace_lettres(d, M, y, "Glisse", f, couleur, 0.5)
    else:
        espace_lettres(d, L - M - 58, y, "Glisse", f, couleur, 1.5, droite=True)


def annotation(img, s, pol, c, H, story=False):
    """Un petit mot « écrit à la main », légèrement penché (ex. « sauf que… »)."""
    texte = s.get("annotation")
    if not texte:
        return
    f = pol.get("manuscrite", int(s.get("annotationTaille", 58)))
    w, h = int(f.getlength(texte)) + 40, int(f.size * 1.6)
    calque = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(calque).text((20, h * 0.75), texte, font=f, fill=c.get("italique", c["accent"]), anchor="ls")
    calque = calque.rotate(s.get("annotationAngle", 4), expand=True, resample=Image.BICUBIC)
    marge = M_S if story else M
    x = int(s.get("annotationX", L - marge - calque.width if s.get("annotationCote") == "droite" else marge - 10))
    y = int(s.get("annotationY", (H_STORY - BAS_S + 10 if story else H - 185) - calque.height // 2))
    img.paste(calque, (x, y), calque)


def slide_texte(s, da, pol, H, numero, total):
    fond = s.get("fond", "fond")
    dispo = s.get("disposition", "classique")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    entete(d, da, pol, c, numero, total)
    grand = s.get("grand", False)
    tailles = (104, 40, 36) if grand else (80, 40, 36)

    if dispo == "liste":  # titre en haut, puis les points numérotés
        titre = blocs_qui_rentrent({"titre": s.get("titre")}, L - 2 * M, 360, pol, (72, 40, 36))
        for t in [int(x * REG["texte"]) for x in (42, 39, 36, 33, 30, 27)]:
            points = blocs_liste(s.get("points", []), L - 2 * M, pol, t)
            if hauteur_pile(titre) + 70 + hauteur_liste(points) <= H - 360:
                break
        h = hauteur_pile(titre) + 70 + hauteur_liste(points) + (110 if s.get("bouton") else 0)
        y = max(210, (H - h) / 2 + 10)
        y = dessiner_pile(d, titre, M, y, c) + 70
        y = dessiner_liste(d, points, M, y, pol, c)
        if s.get("bouton"):
            bouton(d, M, y + 50, s["bouton"], pol, c)
        return img

    if dispo == "encadre":  # le texte dans une carte arrondie de l'autre couleur claire
        cc = teintes(da, carte_contraste(fond))
        P = 76
        blocs = blocs_qui_rentrent(s, L - 2 * M - 2 * P, H - 560, pol, (70, 38, 34))
        h = hauteur_pile(blocs) + (110 if s.get("bouton") else 0)
        y0 = (H - h - 2 * P) / 2 + 20
        d.rounded_rectangle([M, y0, L - M, y0 + h + 2 * P], 40, fill=cc["fond"])
        y = dessiner_pile(d, blocs, M + P, y0 + P, cc)
        if s.get("bouton"):
            bouton(d, M + P, y + 40, s["bouton"], pol, cc)
        return img

    centre = dispo == "centre"
    blocs = blocs_qui_rentrent(s, L - 2 * M, H - 420, pol, tailles)
    h = hauteur_pile(blocs) + (60 if grand else 0) + (110 if s.get("bouton") else 0)
    place = s.get("place", "centre" if centre else ("bas" if grand else "centre"))
    y = {"haut": 220, "centre": (H - h) / 2 + 20, "bas": H - 170 - h}[place]
    y = dessiner_pile(d, blocs, M, y, c, L - 2 * M if centre else None)
    xb = (L - 96) / 2 if centre else M
    if grand:  # le petit trait d'accent sous le titre de couverture
        d.rounded_rectangle([xb, y + 34, xb + 96, y + 42], 4, fill=c["accent"])
    if s.get("bouton"):
        fb = pol.get("texte", 34, 600)
        bouton(d, (L - fb.getlength(s["bouton"]) - 54) / 2 if centre else M, y + 44, s["bouton"], pol, c)
    return img


def slide_photo(s, da, pol, H, numero, total, dossier_photos):
    if s.get("disposition", "carte") == "plein":
        c = teintes(da, "photo")
        img = photo(dossier_photos / s["photo"], (L, H), s.get("cadrage", (0.5, 0.4)))
        blocs = blocs_qui_rentrent(s, L - 2 * M, H * 0.45, pol, (80, 40, 36))
        h = hauteur_pile(blocs) + (110 if s.get("bouton") else 0) + (100 if s.get("annotation") else 0)
        if s.get("zone") == "haut":
            # le texte en haut : le voile descend depuis le haut, et le bas de la photo reste bien visible
            y0 = 190
            fin = y0 + h + 300
            # (et un léger voile en bas, pour lire « Glisse » sur la photo)
            voile(img, c["fond"], [max(0.18 if i > fin else min(0.86, 0.18 + 0.68 * ((fin - i) / 380) ** 1.3),
                                       0.55 * max(0, (i - (H - 280)) / 280)) for i in range(H)])
        else:
            y0 = H - 150 - h
            # le voile foncé monte depuis le bas, assez dense derrière le texte pour bien le lire
            debut = max(0, y0 - 380)
            voile(img, c["fond"], [0.18 if i < debut else min(0.86, 0.18 + 0.68 * ((i - debut) / 380) ** 1.3) for i in range(H)])
        d = ImageDraw.Draw(img, "RGBA")
        entete(d, da, pol, c, numero, total)
        y = dessiner_pile(d, blocs, M, y0, c)
        if s.get("bouton"):
            bouton(d, M, y + 44, s["bouton"], pol, c)
            y += 110
        if s.get("zone") == "haut" and s.get("annotation"):
            s.setdefault("annotationY", int(y + 6))  # le mot à la main juste sous le texte, pas sur la photo
        return img
    if s.get("disposition") == "moitie":
        # la photo bord à bord sur une moitié (en haut, ou en bas avec "cote": "bas"), le texte sur l'autre
        fond = s.get("fond", "fond")
        c = teintes(da, fond)
        img = Image.new("RGB", (L, H), c["fond"])
        hp = int(H * 0.52)
        bas = s.get("cote") == "bas"
        img.paste(photo(dossier_photos / s["photo"], (L, hp), s.get("cadrage", (0.5, 0.4))), (0, H - hp if bas else 0))
        d = ImageDraw.Draw(img, "RGBA")
        if bas:
            voile(img, "#000000", [0.38 * max(0, (i - (H - 240)) / 240) for i in range(H)])  # pour lire « Glisse » sur la photo
            d = ImageDraw.Draw(img, "RGBA")
            entete(d, da, pol, c, numero, total)
            zone = (170, H - hp - 60)
        else:
            voile(img, "#000000", [0.32 * max(0, 1 - i / 220) for i in range(H)])  # pour lire l'en-tête sur la photo
            d = ImageDraw.Draw(img, "RGBA")
            entete(d, da, pol, teintes(da, "photo"), numero, total)
            zone = (hp + 70, H - 90)
        blocs = blocs_qui_rentrent(s, L - 2 * M, zone[1] - zone[0] - (110 if s.get("bouton") else 0), pol, (68, 38, 34))
        h = hauteur_pile(blocs) + (110 if s.get("bouton") else 0)
        y = dessiner_pile(d, blocs, M, zone[0] + max(0, (zone[1] - zone[0] - h) / 2), c)
        if s.get("bouton"):
            bouton(d, M, y + 40, s["bouton"], pol, c)
        return img
    if s.get("disposition") == "cercle":
        # un portrait rond, centré, et le texte centré dessous : parfait pour se présenter ou un avis
        fond = s.get("fond", "doux")
        c = teintes(da, fond)
        img = Image.new("RGB", (L, H), c["fond"])
        D = 470
        d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([(L - D) / 2 - 14, 186, (L + D) / 2 + 14, 186 + D + 28], fill=c["accent"])
        coller_arrondi(img, photo(dossier_photos / s["photo"], (D, D), s.get("cadrage", (0.5, 0.35))), ((L - D) // 2, 200), "cercle")
        d = ImageDraw.Draw(img, "RGBA")
        entete(d, da, pol, c, numero, total)
        y0 = 200 + D + 90
        blocs = blocs_qui_rentrent(s, L - 2 * M, H - y0 - 100 - (110 if s.get("bouton") else 0), pol, (66, 38, 34))
        y = dessiner_pile(d, blocs, M, y0, c, L - 2 * M)
        if s.get("bouton"):
            fb = pol.get("texte", 34, 600)
            bouton(d, (L - fb.getlength(s["bouton"]) - 54) / 2, y + 40, s["bouton"], pol, c)
        return img
    # « carte » : la photo en haut dans une carte arrondie, le texte dessous
    fond = s.get("fond", "fond")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H), c["fond"])
    haut, h_photo = 150, int(H * 0.47)
    p = photo(dossier_photos / s["photo"], (L - 2 * M, h_photo), s.get("cadrage", (0.5, 0.4)))
    masque = Image.new("L", p.size, 0)
    ImageDraw.Draw(masque).rounded_rectangle([0, 0, p.size[0] - 1, p.size[1] - 1], 36, fill=255)
    img.paste(p, (M, haut), masque)
    d = ImageDraw.Draw(img, "RGBA")
    entete(d, da, pol, c, numero, total, y=104)
    y0 = haut + h_photo + 70
    blocs = blocs_qui_rentrent(s, L - 2 * M, H - y0 - 110 - (110 if s.get("bouton") else 0), pol, (68, 38, 34))
    y = dessiner_pile(d, blocs, M, y0, c)
    if s.get("bouton"):
        bouton(d, M, y + 40, s["bouton"], pol, c)
    return img


def slide_chiffre(s, da, pol, H, numero, total):
    fond = s.get("fond", "doux")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    entete(d, da, pol, c, numero, total)
    if s.get("citation"):
        guillemet = pol.get("accent", 300, 500)
        q = Bloc(s["citation"], "petit", 60, L - 2 * M, pol, interligne=1.3)  # tout en italique d'accent
        h = 170 + q.hauteur + 90
        y = (H - h) / 2
        d.text((M - 8, y + 210), "“", font=guillemet, fill=c["accent"], anchor="ls")
        y += 190
        q.dessiner(d, M, y, c["titre"], c)
        y += q.hauteur + 50
        d.rounded_rectangle([M, y, M + 56, y + 5], 3, fill=c["accent"])
        if s.get("auteur"):
            espace_lettres(d, M + 80, y + 12, s["auteur"], pol.get("texte", 30, 500), c["petit"], 0.5, anchor="lm")
        return img
    grand = pol.get("titre", 260)
    chiffre = s["chiffre"]
    while grand.getlength(chiffre) > L - 2 * M and grand.size > 120:
        grand = pol.get("titre", grand.size - 20)
    reste = blocs_qui_rentrent({k: s.get(k) for k in ("titre", "texte", "petit")}, L - 2 * M, H * 0.4, pol, (64, 38, 34))
    h = grand.size * 1.1 + 56 + hauteur_pile(reste)
    y = (H - h) / 2 + 30
    base = y + grand.size * 0.8
    d.text((M - 6, base), chiffre, font=grand, fill=c["titre"], anchor="ls")
    bas = base + grand.size * 0.26  # sous les chiffres qui descendent (« 5 » de certaines polices)
    d.rounded_rectangle([M, bas, M + 96, bas + 8], 4, fill=c["accent"])
    dessiner_pile(d, reste, M, bas + 56, c)
    return img


# ------------------------------------------------------------------ messages et note (carrousel ET stories)
def slide_messages(s, da, pol, H, numero, total, story=False):
    """Une conversation façon messagerie : ses bulles (« moi ») à droite, les autres à gauche."""
    fond = s.get("fond", "fonce")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    marge = M_S if story else M
    if not story:
        entete(d, da, pol, c, numero, total)
    y = (HAUT_S if story else 210)
    if s.get("titre"):
        titre = blocs_qui_rentrent({"titre": s["titre"]}, L - 2 * marge, 420, pol, (78, 40, 36), story=story)
        y = dessiner_pile(d, titre, marge, y, c) + 60
    clair = fond in ("fonce", "photo", "accent")
    bulle_autre = da["couleurs"]["fond"] if clair else ("#FFFFFF" if fond != "fond" else da["couleurs"]["doux"])
    bas = H - (BAS_S if story else 170)
    for taille in ((50, 46, 42, 38, 34) if story else (46, 42, 38, 35, 32, 29)):  # on réduit si ça ne rentre pas
        bulles = [(m, Bloc(m["texte"], "texte", taille, (L - 2 * marge) * 0.72 - 2 * taille, pol)) for m in s.get("messages", [])]
        haut_conv = sum(b.hauteur + taille * 1.24 + 22 + (taille if m.get("nom") else 0) for m, b in bulles)
        if y + haut_conv <= bas:
            break
    y += max(0, (bas - y - haut_conv) * 0.35)  # un peu plus haut que le milieu de la place libre
    for m, b in bulles:
        moi = m.get("de") == "moi"
        px, py = b.taille, b.taille * 0.62
        w, h = b.largeur + 2 * px, b.hauteur + 2 * py
        x = L - marge - w if moi else marge
        if m.get("nom") and not moi:
            d.text((x + 8, y + b.taille * 0.8), m["nom"], font=pol.get("texte", int(b.taille * 0.7), 600), fill=c["discret"], anchor="ls")
            y += b.taille
        fond_bulle = c["accent"] if moi else bulle_autre
        d.rounded_rectangle([x, y, x + w, y + h], int(b.taille * 0.95), fill=fond_bulle,
                            corners=(True, True, not moi, moi))
        teinte = dict(c, accent=c["fond"] if moi else c["accent"], surAccent=c["accent"] if moi else c["surAccent"])
        b.dessiner(d, x + px, y + py - b.taille * 0.12, c["surAccent"] if moi else da["couleurs"]["fonce"], teinte)
        y += h + 22
    return img


def slide_note(s, da, pol, H, numero, total, story=False):
    """Un titre, puis une note sur papier blanc tenue par un morceau de scotch, un peu penchée."""
    fond = s.get("fond", "doux")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    marge = M_S if story else M
    if not story:
        entete(d, da, pol, c, numero, total)
    y = (HAUT_S if story else 220)
    if s.get("titre"):
        titre = blocs_qui_rentrent({"titre": s["titre"]}, L - 2 * marge, 480, pol, (96, 40, 36), story=story)
        y = dessiner_pile(d, titre, marge, y, c) + 80
    # la note, dessinée à plat puis penchée
    lw = L - 2 * marge - 120
    texte = blocs_qui_rentrent({"texte": s.get("note", "")}, lw - 120, 520, pol, (60, 46, 36), point=False)
    hn = int(hauteur_pile(texte) + 140)
    papier = "#FFFFFF" if fond != "fond" else da["couleurs"]["doux"]
    note = Image.new("RGBA", (lw + 60, hn + 90), (0, 0, 0, 0))
    dn = ImageDraw.Draw(note, "RGBA")
    dn.rounded_rectangle([34, 40, lw + 34, hn + 44], 10, fill=(0, 0, 0, 34))  # ombre
    dn.rounded_rectangle([30, 30, lw + 30, hn + 30], 10, fill=papier)
    dessiner_pile(dn, texte, 90, 100, dict(teintes(da, "fond"), texte=da["couleurs"]["fonce"]), lw - 120)
    note = note.rotate(s.get("angle", -2.5), expand=True, resample=Image.BICUBIC)
    x = (L - note.width) // 2
    img.paste(note, (x, int(y)), note)
    # le scotch
    scotch = Image.new("RGBA", (190, 54), rgba(da["couleurs"]["accent"], 150))
    scotch = scotch.rotate(5, expand=True, resample=Image.BICUBIC)
    img.paste(scotch, ((L - scotch.width) // 2, int(y) + 4), scotch)
    return img


# ------------------------------------------------------------------ stories
HAUT_S, BAS_S, M_S = 270, 400, 90  # sous le nom du compte ; au-dessus de « Envoyer un message »


def etiquette(d, texte, x, y, pol, c):
    """Une petite pastille en capitales au-dessus du titre ; renvoie la place prise."""
    f = pol.get("texte", 28, 600)
    t = texte.upper()
    w = sum(f.getlength(ch) for ch in t) + 2.5 * (len(t) - 1)
    d.rounded_rectangle([x, y, x + w + 48, y + 58], 29, fill=c["accent"])
    espace_lettres(d, x + 24, y + 29, t, f, c["surAccent"], 2.5, anchor="lm")
    return 88


def story_photo(s, da, pol, dossier_photos):
    if s.get("disposition") == "cadre":
        # la photo nette dans une carte arrondie, le texte dessous sur un fond uni
        c = teintes(da, s.get("fond", "doux"))
        img = Image.new("RGB", (L, H_STORY), c["fond"])
        hp = 900
        coller_arrondi(img, photo(dossier_photos / s["photo"], (L - 2 * M_S, hp), s.get("cadrage", (0.5, 0.4))), (M_S, HAUT_S - 30), 40)
        d = ImageDraw.Draw(img, "RGBA")
        y0 = HAUT_S - 30 + hp + 70
        blocs = blocs_qui_rentrent(s, L - 2 * M_S, H_STORY - BAS_S - y0, pol, (76, 42, 36), story=True)
        dessiner_pile(d, blocs, M_S, y0, c)
        return img
    c = teintes(da, "photo")
    img = photo(dossier_photos / s["photo"], (L, H_STORY), s.get("cadrage", (0.5, 0.5)))
    blocs = blocs_qui_rentrent(s, L - 2 * M_S, 760, pol, (84, 44, 38), story=True)
    h = hauteur_pile(blocs) + (88 if s.get("etiquette") else 0)
    haut = s.get("zone", "bas") == "haut"
    y0 = s.get("y", HAUT_S if haut else H_STORY - BAS_S - h)
    # voile foncé sur toute la photo, plus dense du côté du texte
    voile(img, c["fond"], [0.42 + 0.36 * ((1 - i / H_STORY) if haut else i / H_STORY) ** 1.6 for i in range(H_STORY)])
    d = ImageDraw.Draw(img, "RGBA")
    if s.get("etiquette"):
        y0 += etiquette(d, s["etiquette"], M_S, y0, pol, c)
    dessiner_pile(d, blocs, M_S, y0, c)
    return img


def story_uni(s, da, pol):
    fond = s.get("fond", "doux")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H_STORY), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    if s.get("disposition") == "liste":
        titre = blocs_qui_rentrent({"titre": s.get("titre")}, L - 2 * M_S, 500, pol, (80, 44, 38), story=True)
        points = blocs_liste(s.get("points", []), L - 2 * M_S, pol, int(44 * REG["texte"]))
        h = hauteur_pile(titre) + 80 + hauteur_liste(points, 40)
        y = dessiner_pile(d, titre, M_S, (H_STORY - h) / 2 - 60, c) + 80
        dessiner_liste(d, points, M_S, y, pol, c, 40)
        return img
    centre = s.get("disposition") == "centre"
    blocs = blocs_qui_rentrent(s, L - 2 * M_S, 1100, pol, (92, 46, 40), story=True)
    h = hauteur_pile(blocs)
    dessiner_pile(d, blocs, M_S, (H_STORY - h) / 2 - 60, c, L - 2 * M_S if centre else None)
    return img


def story_interaction(s, da, pol, reperes):
    fond = s.get("fond", "doux")
    c = teintes(da, fond)
    img = Image.new("RGB", (L, H_STORY), c["fond"])
    d = ImageDraw.Draw(img, "RGBA")
    blocs = blocs_qui_rentrent(s, L - 2 * M_S, 600, pol, (88, 44, 38), point=True, story=True)
    y = dessiner_pile(d, blocs, M_S, 420, c)
    if s.get("motcle"):
        f = pol.get("titre", 150)
        mot = s["motcle"]
        w = f.getlength(mot)
        h = 230
        x = (L - w) / 2 - 70
        y0 = max(y + 160, 980)
        d.rounded_rectangle([x, y0, x + w + 140, y0 + h], 46, fill=c["accent"])
        d.text((L / 2, y0 + h / 2 + 6), mot, font=f, fill=c["surAccent"], anchor="mm")
        if s.get("sousMotcle"):
            f2 = pol.get("texte", 36, 500)
            d.text((L / 2, y0 + h + 70), s["sousMotcle"], font=f2, fill=c["petit"], anchor="mm")
    elif reperes and s.get("sticker"):
        # la place du sticker Instagram : seulement dans l'aperçu
        y0 = max(y + 120, 950)
        boite = [M_S + 60, y0, L - M_S - 60, y0 + 300]
        for x in range(int(boite[0]), int(boite[2]), 36):
            d.line([(x, boite[1]), (min(x + 18, boite[2]), boite[1])], fill=c["discret"], width=3)
            d.line([(x, boite[3]), (min(x + 18, boite[2]), boite[3])], fill=c["discret"], width=3)
        for yy in range(int(boite[1]), int(boite[3]), 36):
            d.line([(boite[0], yy), (boite[0], min(yy + 18, boite[3]))], fill=c["discret"], width=3)
            d.line([(boite[2], yy), (boite[2], min(yy + 18, boite[3]))], fill=c["discret"], width=3)
        d.text((L / 2, y0 + 150), f"ici : ton sticker {s['sticker']}", font=pol.get("texte", 34, 500),
               fill=c["discret"], anchor="mm")
    return img


# ------------------------------------------------------------------ planche (tout d'un coup)
def planche(images, sortie, fond="#F4F2EF", largeur_vignette=None):
    n = len(images)
    w0, h0 = images[0].size
    lv = largeur_vignette or (300 if h0 > 1500 else 360)
    hv = int(h0 * lv / w0)
    par_ligne = min(n, 5 if h0 > 1500 else 4)
    lignes = (n + par_ligne - 1) // par_ligne
    ecart = 36
    P = Image.new("RGB", (par_ligne * lv + (par_ligne + 1) * ecart, lignes * hv + (lignes + 1) * ecart), fond)
    for i, im in enumerate(images):
        x = ecart + (i % par_ligne) * (lv + ecart)
        y = ecart + (i // par_ligne) * (hv + ecart)
        v = im.resize((lv, hv), Image.LANCZOS)
        masque = Image.new("L", v.size, 0)
        ImageDraw.Draw(masque).rounded_rectangle([0, 0, lv - 1, hv - 1], 14, fill=255)
        P.paste(v, (x, y), masque)
    P.save(sortie)


def rendre(contenu, da, pol, photos, reperes=False):
    """Les images d'un carrousel ou d'un set de stories : [(nom du fichier, image)]."""
    regler(contenu.get("style"))
    slides, sortie = contenu["slides"], []
    if contenu.get("format", "carrousel") == "carrousel":
        H = TAILLES[contenu.get("taille", "4:5")]
        for i, s in enumerate(slides, 1):
            m = s.get("modele", "texte")
            if m == "photo":
                img = slide_photo(s, da, pol, H, i, len(slides), photos)
            elif m == "chiffre":
                img = slide_chiffre(s, da, pol, H, i, len(slides))
            elif m == "messages":
                img = slide_messages(s, da, pol, H, i, len(slides))
            elif m == "note":
                img = slide_note(s, da, pol, H, i, len(slides))
            elif m == "ella":  # photo + interface iPhone / Instagram (ella.py)
                sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
                import ella
                img = ella.slide_ella(s, da, pol, H, i, len(slides), photos, entete, teintes)
            else:
                img = slide_texte(s, da, pol, H, i, len(slides))
            c = teintes(da, fond_du_bas(s))
            annotation(img, s, pol, c, H)
            pied(img, pol, c, H, i, len(slides))
            sortie.append((f"slide-{i:02d}.png", img))
    else:
        for i, s in enumerate(slides, 1):
            m = s.get("modele", "uni")
            if m == "photo":
                img = story_photo(s, da, pol, photos)
            elif m == "interaction":
                img = story_interaction(s, da, pol, reperes)
            elif m == "messages":
                img = slide_messages(s, da, pol, H_STORY, i, len(slides), story=True)
            elif m == "note":
                img = slide_note(s, da, pol, H_STORY, i, len(slides), story=True)
            else:
                img = story_uni(s, da, pol)
            annotation(img, s, pol, teintes(da, fond_du_bas(s, story=True)), H_STORY, story=True)
            sortie.append((f"story-{i:02d}.png", img))
    return sortie


def fond_du_bas(s, story=False):
    """Le fond sur lequel tombent « Glisse » et l'annotation (en bas de la slide)."""
    m, dispo = s.get("modele", "uni" if story else "texte"), s.get("disposition")
    if m == "photo" and (dispo in (None, "plein", "voile") if story else dispo == "plein"):
        return "photo"
    if m == "photo" and dispo == "moitie" and s.get("cote") == "bas":
        return "photo"
    if m == "ella":  # photo plein cadre : claire (look « objet ») ou foncée
        return "fond" if s.get("look") == "objet" else "photo"
    defaut = {"chiffre": "doux", "messages": "fonce", "note": "doux", "uni": "doux", "interaction": "doux",
              "photo": "doux" if dispo == "cercle" or (story and dispo == "cadre") else "fond"}.get(m, "fond")
    return s.get("fond", defaut)


def da_et_polices(contenu_json=None, da=None, polices=None):
    """Sa DA et ses polices, trouvées toutes seules dans son dossier si on ne les donne pas."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import chemins
    if not da:
        da = chemins.fichier_da(chemins.studio(os.path.dirname(contenu_json) if contenu_json else None))
    d = charger_da(da)
    return d, Polices(polices or chemins.DOSSIERS_POLICES, d)


def dossier_photos(contenu, contenu_json):
    """Le dossier des photos : celui écrit dans le contenu, sinon « Photos » de son dossier."""
    base = Path(contenu_json).resolve().parent
    if contenu.get("photos"):
        return (base / contenu["photos"]).resolve()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import chemins
    try:
        return Path(chemins.dossier(chemins.studio(str(base)), "photos"))
    except SystemExit:
        return base


def main():
    p = argparse.ArgumentParser()
    p.add_argument("contenu")
    p.add_argument("--da")
    p.add_argument("--polices")
    p.add_argument("--sortie")
    p.add_argument("--reperes", action="store_true")
    p.add_argument("--planche")
    a = p.parse_args()

    contenu_json = Path(a.contenu).resolve()
    contenu = json.loads(contenu_json.read_text(encoding="utf-8"))
    da, pol = da_et_polices(str(contenu_json), a.da, a.polices)
    sortie = Path(a.sortie or contenu_json.parent / "images")
    sortie.mkdir(parents=True, exist_ok=True)
    images = rendre(contenu, da, pol, dossier_photos(contenu, contenu_json), a.reperes)
    for nom, img in images:
        img.save(sortie / nom)
    if contenu.get("legende"):
        (sortie / "legende.txt").write_text(contenu["legende"] + "\n", encoding="utf-8")
    if a.planche:
        planche([img for _, img in images], a.planche)
    print(f"✓ {len(images)} images dans {sortie}")


if __name__ == "__main__":
    main()
