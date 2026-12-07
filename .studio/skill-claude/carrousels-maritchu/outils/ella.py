"""Les slides « photo + interface » (modèle "ella") : une photo plein cadre un peu désaturée, un titre énorme, et des
éléments d'interface d'iPhone / d'Instagram posés comme des stickers (texte sélectionné, menu Copier, boutons en verre,
carte blanche, carré de mise au point). Très peu de texte. Toujours dans SA DA (ses polices, sa couleur d'accent).

Dans le contenu.json : {"modele": "ella", "look": "selection" | "objet" | "geant", "photo": "…", "cadrage": [x, y], …}
  selection  "surtitre" (ligne fine, police d'accent) + "titre" (en gras, sélectionné comme du texte sur iPhone),
             "bulle" (petite phrase dans une pilule blanche), "pointage": [x, y] (carré de mise au point, en 0..1)
  objet      photo claire ; "surtitre" (ligne droite) + "titre" (UN mot géant en italique), "fantome" (petit texte
             répété en pâle), "boutons": true (Republier / Partager en verre), "carte" (2 ou 3 lignes dans une carte
             blanche, [mot] surligné)
  geant      "menu": true (menu « Copier | Tout sélectionner » d'iOS), "surtitre" (petite ligne), "titre" (un mot,
             coupé en deux lignes : "Mon-|tage"), "texte" (une ligne dessous), "machine": [lignes en police machine à
             écrire], "fleche": true (flèche en pointillés dessinée), "pseudo" ("@…" en bas à droite)
  pour tous  "emojis": [["✨", x, y, taille], …] (positions en 0..1 ; seulement si l'ordinateur a la police des
             emojis, sinon ils sont simplement omis), "gris" (0..1, désaturation), "lumiere" (0.5 à 1.1)
"""
import math
import os
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps

L = 1080
M = 96
EMOJIS = ["/System/Library/Fonts/Apple Color Emoji.ttc"]
MACHINES = ["/System/Library/Fonts/SFNSMono.ttf", "/System/Library/Fonts/Courier.ttc", "/Library/Fonts/Courier New.ttf",
            os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", "cour.ttf")]
BLANC = (255, 255, 255, 255)


def rgba(hexa, alpha=255):
    h = hexa.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def photo_grise(chemin, taille, cadrage, gris, lumiere):
    im = ImageOps.fit(ImageOps.exif_transpose(Image.open(chemin)).convert("RGB"), taille, Image.LANCZOS,
                      centering=tuple(cadrage))
    im = Image.blend(im, ImageOps.grayscale(im).convert("RGB"), gris)
    return ImageEnhance.Brightness(im).enhance(lumiere).convert("RGBA")


def premiere(chemins):
    return next((c for c in chemins if os.path.exists(c)), None)


def machine(taille, pol):
    f = premiere(MACHINES)
    return ImageFont.truetype(f, taille) if f else pol.get("texte", taille, 500)


def ajuste(texte, faire, taille, largeur, mini=40):
    """La plus grande taille (≤ taille) où le texte tient dans la largeur."""
    while taille > mini and faire(taille).getlength(texte) > largeur:
        taille -= 4
    return faire(taille)


def ombre_texte(img, xy, texte, f, couleur, anchor="ls", force=90):
    calque = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(calque).text((xy[0], xy[1] + 4), texte, font=f, fill=(0, 0, 0, force), anchor=anchor)
    from PIL import ImageFilter
    img.alpha_composite(calque.filter(ImageFilter.GaussianBlur(10)))
    ImageDraw.Draw(img).text(xy, texte, font=f, fill=couleur, anchor=anchor)


def ombre_douce(img, box, rayon, force=55, decalage=10, flou=20):
    from PIL import ImageFilter
    calque = Image.new("RGBA", img.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = box
    ImageDraw.Draw(calque).rounded_rectangle([x0, y0 + decalage, x1, y1 + decalage], rayon, fill=(0, 0, 0, force))
    img.alpha_composite(calque.filter(ImageFilter.GaussianBlur(flou)))


def emoji(img, car, x, y, taille, angle=0):
    f = premiere(EMOJIS)
    if not f:
        return
    t = Image.new("RGBA", (190, 190), (0, 0, 0, 0))
    ImageDraw.Draw(t).text((10, 10), car, font=ImageFont.truetype(f, 160), embedded_color=True)
    if not t.getbbox():
        return
    t = t.crop(t.getbbox()).resize((taille, taille), Image.LANCZOS).rotate(angle, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(t, (int(x - t.width / 2), int(y - t.height / 2)))


def selection(img, box, accent):
    """Texte sélectionné façon iPhone : fond de sa couleur d'accent, transparent, + deux poignées."""
    calque = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(calque)
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=accent[:3] + (110,))
    d.line([(x0, y0 - 6), (x0, y1)], fill=accent, width=5)
    d.ellipse([x0 - 13, y0 - 30, x0 + 13, y0 - 4], fill=accent)
    d.line([(x1, y0), (x1, y1 + 6)], fill=accent, width=5)
    d.ellipse([x1 - 13, y1 + 4, x1 + 13, y1 + 30], fill=accent)
    img.alpha_composite(calque)


def pilule(img, x, y, texte, f, couleur, fond=(255, 255, 255, 235), pad=(34, 20), surligne=None):
    """Une bulle blanche arrondie ; « [mot] » surligné de sa couleur d'accent. Renvoie la boîte."""
    d = ImageDraw.Draw(img)
    morceaux = re.split(r"(\[[^\]]+\])", texte)
    w = sum(f.getlength(m.strip("[]")) for m in morceaux) + (16 if surligne else 0)
    h = f.size
    box = [x, y, x + w + 2 * pad[0], y + h + 2 * pad[1]]
    ombre_douce(img, box, (box[3] - box[1]) // 2, force=45, decalage=8, flou=18)
    calque = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(calque).rounded_rectangle(box, (box[3] - box[1]) // 2, fill=fond)
    img.alpha_composite(calque)
    d = ImageDraw.Draw(img)
    cx, base = x + pad[0], y + pad[1] + h * 0.8
    for m in morceaux:
        if not m:
            continue
        if m.startswith("[") and surligne:
            t = m.strip("[]")
            tw = f.getlength(t)
            d.rounded_rectangle([cx, y + pad[1] - 6, cx + tw + 16, y + pad[1] + h + 8], 10, fill=surligne[0])
            d.text((cx + 8, base), t, font=f, fill=surligne[1], anchor="ls")
            cx += tw + 16
        else:
            d.text((cx, base), m.strip("[]"), font=f, fill=couleur, anchor="ls")
            cx += f.getlength(m.strip("[]"))
    return box


def menu_ios(img, x, y, f, mots=("Copier", "Tout sélectionner", "Partager")):
    """Le petit menu noir d'iOS au-dessus d'un texte sélectionné."""
    d = ImageDraw.Draw(img)
    largeurs = [f.getlength(m) + 44 for m in mots] + [50]
    box = [x, y, x + sum(largeurs), y + 64]
    calque = Image.new("RGBA", img.size, (0, 0, 0, 0))
    dc = ImageDraw.Draw(calque)
    dc.rounded_rectangle(box, 18, fill=(38, 36, 36, 235))
    cx = x
    for k, m in enumerate(list(mots) + ["›"]):
        dc.text((cx + largeurs[k] / 2, y + 32), m, font=f, fill=BLANC, anchor="mm")
        cx += largeurs[k]
        if k < len(mots):
            dc.line([(cx, y + 14), (cx, y + 50)], fill=(255, 255, 255, 90), width=2)
    img.alpha_composite(calque)


def mise_au_point(img, cx, cy, cote=200, couleur=(255, 220, 110, 255)):
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = cx - cote / 2, cy - cote / 2, cx + cote / 2, cy + cote / 2
    d.rectangle([x0, y0, x1, y1], outline=couleur, width=3)
    for a, b in [((cx, y0), (cx, y0 + 16)), ((cx, y1), (cx, y1 - 16)), ((x0, cy), (x0 + 16, cy)), ((x1, cy), (x1 - 16, cy))]:
        d.line([a, b], fill=couleur, width=3)


def tirets(img, points, couleur=BLANC, largeur=5, pas=18):
    """Une flèche dessinée en pointillés, qui suit une suite de points."""
    d = ImageDraw.Draw(img)
    seg = []
    for (xa, ya), (xb, yb) in zip(points, points[1:]):
        n = max(1, int(math.dist((xa, ya), (xb, yb)) / 4))
        seg += [(xa + (xb - xa) * i / n, ya + (yb - ya) * i / n) for i in range(n)]
    acc, trait = 0, True
    for p, q in zip(seg, seg[1:]):
        if trait:
            d.line([p, q], fill=couleur, width=largeur)
        acc += math.dist(p, q)
        if acc > pas:
            acc, trait = 0, not trait
    (xa, ya), (xb, yb) = seg[-6], seg[-1]
    ang = math.atan2(yb - ya, xb - xa)
    for s in (1.5, -1.5):
        d.line([(xb, yb), (xb - 26 * math.cos(ang + s * 0.5), yb - 26 * math.sin(ang + s * 0.5))], fill=couleur, width=largeur)


def republier(d, cx, cy, couleur):
    """L'icône « Republier » d'Instagram : deux flèches qui tournent."""
    r = 12
    d.arc([cx - r, cy - r, cx + r, cy + r], 200, 340, fill=couleur, width=3)
    d.arc([cx - r, cy - r, cx + r, cy + r], 20, 160, fill=couleur, width=3)
    d.polygon([(cx + r - 6, cy - 8), (cx + r + 6, cy - 8), (cx + r, cy)], fill=couleur)
    d.polygon([(cx - r - 6, cy + 8), (cx - r + 6, cy + 8), (cx - r, cy)], fill=couleur)


def avion(d, x, y, couleur):
    d.polygon([(x, y + 8), (x + 30, y - 6), (x + 18, y + 24), (x + 13, y + 11)], outline=couleur, width=3)
    d.line([(x + 13, y + 11), (x + 30, y - 6)], fill=couleur, width=3)


def les_emojis(img, s, H):
    for e in s.get("emojis", []):
        car, x, y = e[0], e[1], e[2]
        emoji(img, car, x * L, y * H, int(e[3]) if len(e) > 3 else 60, e[4] if len(e) > 4 else 0)


# ------------------------------------------------------------------ les 3 looks
def look_selection(s, da, pol, H, img):
    c = da["couleurs"]
    accent = rgba(c["accent"])
    y = int(H * 0.2)
    if s.get("surtitre"):
        f1 = ajuste(s["surtitre"], lambda t: pol.get("accent", t, 400, True), 100, L - 2 * M)
        ombre_texte(img, (L / 2, y + f1.size), s["surtitre"], f1, BLANC, anchor="ms")
        y += int(f1.size * 1.15)
    f2 = ajuste(s["titre"], lambda t: pol.get("titre", t), 118, L - 2 * M - 40)
    w = f2.getlength(s["titre"])
    selection(img, ((L - w) / 2 - 16, y + 6, (L + w) / 2 + 16, y + f2.size * 1.18), accent)
    ombre_texte(img, (L / 2, y + f2.size), s["titre"], f2, BLANC, anchor="ms")
    y += int(f2.size * 1.25)
    if s.get("bulle"):
        f = pol.get("texte", 38, 600)
        bx = L - M - f.getlength(s["bulle"].replace("[", "").replace("]", "")) - 100
        b = pilule(img, max(M, int(bx)), y + 60, s["bulle"], f, rgba(c["fonce"]),
                   surligne=(accent, rgba(c.get("surAccent", "#FFFFFF"))))
        emoji(img, "✨", b[0] - 2, b[1] - 20, 52)  # au-dessus du coin de la bulle, sans cacher le texte
    if s.get("pointage"):
        mise_au_point(img, s["pointage"][0] * L, s["pointage"][1] * H)


def look_objet(s, da, pol, H, img):
    c = da["couleurs"]
    fonce, accent = rgba(c["fonce"]), rgba(c["accent"])
    d = ImageDraw.Draw(img)
    if s.get("fantome"):
        f = pol.get("texte", 30, 700)
        for k in range(3):
            d.text((L - M + 20, 190 + k * 40), s["fantome"].upper(), font=f, fill=(255, 255, 255, 170), anchor="ra")
    y = int(H * 0.2)
    if s.get("surtitre"):
        f1 = ajuste(s["surtitre"], lambda t: pol.get("titre", t), 100, L - 2 * M)
        d.text((M - 30, y + f1.size), s["surtitre"], font=f1, fill=fonce, anchor="ls")
        y += int(f1.size * 1.05)
    f2 = ajuste(s["titre"], lambda t: pol.get("accent", t, 400, True), 230, L - M - 40)
    d.text((M + 10, y + f2.size * 0.95), s["titre"], font=f2, fill=fonce, anchor="ls")
    y += int(f2.size * 1.1)
    if s.get("boutons"):
        f = pol.get("texte", 30, 500)
        for k, (mot, icone) in enumerate([("Republier", "↻"), ("Partager", "avion")]):
            b = pilule(img, M - 30, y + 20 + k * 92, "    " + mot, f, fonce, fond=(255, 255, 255, 175), pad=(28, 16))
            dd = ImageDraw.Draw(img)
            if icone == "avion":
                avion(dd, b[0] + 22, (b[1] + b[3]) / 2 - 8, fonce)
            else:
                republier(dd, b[0] + 36, (b[1] + b[3]) / 2, fonce)
    if s.get("carte"):
        lignes = s["carte"].split("|")
        f = pol.get("texte", 42, 600)
        haut = 70 + len(lignes) * 62
        box = [M - 30, H - 150 - haut, M - 30 + 520, H - 150]
        ombre_douce(img, box, 34)
        ImageDraw.Draw(img).rounded_rectangle(box, 34, fill=BLANC)
        for k, l in enumerate(lignes):
            pilule_texte = l.strip()
            yy = box[1] + 50 + k * 62
            x = box[0] + 40
            dd = ImageDraw.Draw(img)
            for m in re.split(r"(\[[^\]]+\])", pilule_texte):
                if not m:
                    continue
                t = m.strip("[]")
                if m.startswith("["):
                    tw = f.getlength(t)
                    dd.rounded_rectangle([x - 4, yy - 2, x + tw + 12, yy + f.size + 6], 10, fill=accent)
                    dd.text((x + 4, yy + f.size * 0.82), t, font=f, fill=rgba(c.get("surAccent", "#FFFFFF")), anchor="ls")
                    x += tw + 20
                else:
                    dd.text((x, yy + f.size * 0.82), t, font=f, fill=fonce, anchor="ls")
                    x += f.getlength(t)


def look_geant(s, da, pol, H, img):
    c = da["couleurs"]
    y = int(H * 0.13)
    if s.get("menu"):
        menu_ios(img, M - 36, y, pol.get("texte", 28, 500), ("Copier", "Tout sélectionner"))
        y += 120
    if s.get("surtitre"):
        f = pol.get("texte", 34, 600)
        ombre_texte(img, (M - 26, y + 34), s["surtitre"], f, BLANC)
        y += 60
    parties = s["titre"].split("|")
    f = ajuste(max(parties, key=len), lambda t: pol.get("titre", t), 200, L - M - 20)
    for p in parties:
        y += int(f.size * 0.92)
        ombre_texte(img, (M - 56, y), p, f, BLANC)
    y += 40
    if s.get("texte"):
        ft = pol.get("texte", 38, 500)
        ombre_texte(img, (M - 26, y + 40), s["texte"], ft, BLANC)
    if s.get("machine"):
        fm = machine(36, pol)
        yb = H - 150 - 50 * len(s["machine"])
        for k, t in enumerate(s["machine"]):
            ombre_texte(img, (M - 26, yb + k * 50), t, fm, BLANC)
        if s.get("fleche"):  # la flèche part juste à droite de la plus longue ligne
            x = M - 26 + max(fm.getlength(t) for t in s["machine"]) + 40
            tirets(img, [(x, yb + 10), (x + 90, yb + 60), (x + 180, yb + 30), (x + 220, yb - 40)])
    if s.get("pseudo"):
        # au-dessus de « Glisse → », pour ne pas le toucher
        ombre_texte(img, (L - M, H - 150), s["pseudo"], pol.get("texte", 30, 600), BLANC, anchor="rs")


LOOKS = {"selection": (look_selection, 0.85, 0.62), "objet": (look_objet, 0.8, 1.05), "geant": (look_geant, 0.55, 0.78)}


def slide_ella(s, da, pol, H, numero, total, dossier_photos, entete, teintes):
    faire, gris, lum = LOOKS.get(s.get("look", "selection"), LOOKS["selection"])
    img = photo_grise(Path(dossier_photos) / s["photo"], (L, H), s.get("cadrage", (0.5, 0.45)),
                      s.get("gris", gris), s.get("lumiere", lum))
    faire(s, da, pol, H, img)
    les_emojis(img, s, H)
    clair = s.get("look") == "objet"
    c = teintes(da, "fond" if clair else "photo")
    entete(ImageDraw.Draw(img, "RGBA"), da, pol, c, numero, total)
    return img.convert("RGB")
