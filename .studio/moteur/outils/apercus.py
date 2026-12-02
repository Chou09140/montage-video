# Aperçus montrés à la cliente pendant la création de sa DA et de son style, avec ses couleurs et ses polices.
# Ils s'affichent dans la PAGE D'APERÇUS, ouverte dans le panneau de droite (http://localhost:3210/apercus?page=<nom>) :
# les styles et les animations y tournent en boucle. La page se met à jour toute seule quand on la réécrit.
#
# Usage : ~/studio-outils/python/bin/python -I apercus.py <action> …
#   page <type> <demande.json> --nom <page>   écrit .studio/apercus/pages/<page>.json (lu par la page d'aperçus)
#   png  <type> <demande.json> --sortie <image.png>   la même chose en image fixe (ex. la planche, à garder)
#   mp4  styles <demande.json> --sortie <video.mp4>   (cloud) les variantes côte à côte, en vidéo qui se lit en boucle
#   video [<sa vidéo>]   prépare la vidéo des aperçus de style : 5 s de SA vidéo, recadrée en vertical
#                        (sans fichier : on revient au fond neutre dans ses couleurs)
#   decouverte           crée travail/decouverte/ : un petit projet pour découvrir l'éditeur avant la première vidéo
# Options communes : --studio <dossier du studio> (par défaut : trouvé depuis le dossier courant).
#
# Les types et leur demande (.json) :
#   duos        {"palette": {fond, doux, fonce, accent}, "phrase": "…", "duos": [{"lettre": "A", "titre": "…", "texte": "…", "accent": "…", "ambiance": "…"}]}
#   carrousels  {"polices": {titre, texte, accent}, "marque": "…", "slides": [{"type": "couverture|texte|fin", "titre": "…", "texte": "…"}],
#                "palettes": [{"nom": "…", "fond", "doux", "fonce", "accent", "surAccent"}]}
#   planche     {"marque": "…", "sousTitre": "…", "couleurs": [{"nom", "hex", "groupe": "principale|signature|nuance", "part", "usage"}],
#                "polices": {…}, "exempleTitre": "…", "regles": [...], "palette": {…}}
#   styles      {"texte": "…", "titre": "…", "sousTitre": "…", "variantes": [{"lettre": "A", "nom": "…", "lignes": ["…"],
#                "style": {surcharge du style}, "effets": {titres, chiffres, icones, cartes…}, "boucle": [0, 4.2], "temps": 1.4}]}
#               (sert aussi pour la galerie des animations ; « temps » = l'instant de l'image fixe en mode png)
# Champs facultatifs de toutes les pages : "titre", "sousTitre", "question". Les polices nommées sont téléchargées au passage.
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402
import polices as gf  # noqa: E402

FPS = 30
VIDEO_ELLE = os.path.join(chemins.PUBLIC, "montages", "apercu-elle.mp4")


# ------------------------------------------------------------------ outils communs
def charger_polices(*familles):
    deja = {x["famille"] for x in json.load(open(gf.LISTE, encoding="utf-8"))} if os.path.exists(gf.LISTE) else set()
    manquantes = [f for f in dict.fromkeys(familles) if f and f not in deja]
    if manquantes:
        sys.argv = ["polices.py", *manquantes]
        gf.main()


def style_de_base(studio):
    try:
        return json.load(open(chemins.style_du_projet(studio), encoding="utf-8"))
    except SystemExit:  # pas encore de style : celui par défaut
        return json.load(open(os.path.join(chemins.REMOTION, "src", "moteur", "styleParDefaut.json"), encoding="utf-8"))


def fond_video(style):
    """Vidéo des aperçus : 5 s de SA vidéo si elle en a donné une, sinon un dégradé dans les couleurs de sa DA."""
    if os.path.exists(VIDEO_ELLE):
        return "montages/apercu-elle.mp4"
    c0 = style["couleurs"]["noir"].lstrip("#")
    c1 = style["couleurs"].get("doux", style["couleurs"]["grisFond"]).lstrip("#")
    nom = f"fond-apercu-{c0}-{c1}.mp4"  # un fond par DA : il change si elle change ses couleurs
    dest = os.path.join(chemins.PUBLIC, "montages", nom)
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"gradients=s=1080x1920:c0=0x{c0}:c1=0x{c1}:x0=0:y0=0:x1=1080:y1=1920:d=10:r=30",
                        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", "10", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", dest], check=True)
    return f"montages/{nom}"


def mots_fixes(texte, debut=0.2, pas=0.24):
    """Mots horodatés à intervalle régulier (aperçu seulement) ; [mot] = mot-clé, _mot_ = trait."""
    out, t = [], debut
    for m in texte.split():
        propre = re.sub(r"[.,;:!?…«»\"\[\]_]", "", m)
        out.append({"text": propre, "start": round(t, 2), "end": round(t + pas - 0.04, 2),
                    **({"motCle": True} if m.startswith("[") else {}), **({"souligne": True} if m.startswith("_") else {})})
        t += pas
    return out


# ------------------------------------------------------------------ demande -> blocs de la page
def blocs_duos(d):
    charger_polices(*[f for x in d["duos"] for f in (x["titre"], x["texte"], x.get("accent"))])
    blocs = []
    for i, x in enumerate(d["duos"]):
        duo = {k: v for k, v in x.items() if k in ("titre", "texte", "accent")}
        lignes = [f"Titres : {x['titre']}", f"Textes : {x['texte']}"] + ([f"Un mot en italique : {x['accent']}"] if x.get("accent") and x["accent"] != x["titre"] else [])
        blocs.append({"lettre": x.get("lettre") or chr(65 + i), "nom": x.get("ambiance", "").capitalize() or None, "lignes": lignes, "large": True,
                      "visuels": [{"composition": "DuosPolices", "props": {"duos": [{**duo, "nom": ""}], "palette": d["palette"], "phrase": d.get("phrase")}}]})
    return blocs


def blocs_carrousels(d):
    charger_polices(d["polices"]["titre"], d["polices"]["texte"], d["polices"].get("accent"))
    blocs = []
    for i, pal in enumerate(d["palettes"]):
        slides = [{"composition": "SlideCarrousel", "props": {"palette": pal, "polices": d["polices"], "marque": d.get("marque", ""),
                                                              "numero": k + 1, "total": len(d["slides"]), **s}} for k, s in enumerate(d["slides"])]
        blocs.append({"lettre": chr(65 + i), "nom": pal.get("nom"), "lignes": pal.get("lignes", []), "large": True, "visuels": slides})
    return blocs


def blocs_planche(d):
    charger_polices(d["polices"]["titre"], d["polices"]["texte"], d["polices"].get("accent"))
    return [{"large": True, "visuels": [{"composition": "PlancheDA", "props": d}]}]


def blocs_styles(d, studio):
    base = style_de_base(studio)
    charger_polices(base["polices"]["titre"], base["polices"]["texte"], base["polices"].get("accentSerif"))
    mots = mots_fixes(d.get("texte", "Voici comment je monte mes [Reels] en cinq minutes avec mon _studio_"))
    duree = max(4.2, mots[-1]["end"] + 1.6)
    cle = next((m["end"] - 0.02 for m in mots if m.get("motCle")), 1.5)  # image fixe : juste après le premier mot fort
    blocs = []
    for i, v in enumerate(d["variantes"]):
        # pas de bruitages dans les aperçus (muets, et les sons n'existent peut-être pas encore)
        effets = {"video": fond_video(base), "duree": duree, "mots": mots, "style": {**v.get("style", {}), "sons": {"actifs": False}}, **v.get("effets", {})}
        blocs.append({"lettre": v.get("lettre"), "nom": v.get("nom"), "lignes": v.get("lignes", []), "temps": v.get("temps", cle),
                      "visuels": [{"composition": "Signature", "props": {"style": base, "effets": effets, "musique": None},
                                   "boucle": v.get("boucle", [0, duree])}]})
    return blocs


# ------------------------------------------------------------------ images fixes (png)
def rendre(composition, images, echelle=1.0):
    """images : [(props, numéro d'image, fichier de sortie)] rendues par scripts/rendre_images.mjs"""
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump({"composition": composition, "echelle": echelle,
                   "images": [{"props": p, "image": n, "sortie": s} for p, n, s in images]}, f, ensure_ascii=False)
    try:
        subprocess.run([chemins.commande("node"), os.path.join(chemins.REMOTION, "scripts", "rendre_images.mjs"), f.name],
                       cwd=chemins.REMOTION, check=True)
    finally:
        os.remove(f.name)


def police_pil(taille, famille=None):
    from PIL import ImageFont
    try:
        faces = [f for f in json.load(open(gf.LISTE, encoding="utf-8")) if f["style"] == "normal"]
        faces = [f for f in faces if f["famille"] == famille] or faces
        f = min(faces, key=lambda x: abs(x["graisse"] - 700))
        return ImageFont.truetype(os.path.join(chemins.PUBLIC, f["fichier"]), taille)
    except Exception:
        return ImageFont.load_default()


def png(blocs, sortie, famille=None):
    """Toutes les images des blocs en une planche : une ligne par bloc, son titre au-dessus."""
    from PIL import Image, ImageDraw
    with tempfile.TemporaryDirectory() as tmp:
        lignes = []
        for i, b in enumerate(blocs):
            ligne = []
            for k, v in enumerate(b["visuels"]):
                f = os.path.join(tmp, f"{i}-{k}.png")
                image = round(b.get("temps", 1.5) * FPS) if v["composition"] == "Signature" else 0
                echelle = {"PlancheDA": 0.75, "DuosPolices": 0.6, "SlideCarrousel": 0.4, "Signature": 0.35}[v["composition"]]
                rendre(v["composition"], [(v["props"], image, f)], echelle)
                ligne.append(f)
            lignes.append(ligne)
        if len(lignes) == 1 and len(lignes[0]) == 1 and not (blocs[0].get("lettre") or blocs[0].get("nom")):
            os.replace(lignes[0][0], sortie)
            return
        rangs = [[Image.open(p).convert("RGB") for p in l] for l in lignes]
        marge, h_etiq = 40, 90
        largeur = max(sum(i.width for i in r) + marge * (len(r) + 1) for r in rangs)
        hauteur = sum(max(i.height for i in r) + h_etiq + marge for r in rangs) + marge
        planche = Image.new("RGB", (largeur, hauteur), "#FFFFFF")
        d, y, police = ImageDraw.Draw(planche), marge, police_pil(48, famille)
        for r, b in zip(rangs, blocs):
            titre = " — ".join(x for x in (b.get("lettre"), b.get("nom")) if x)
            d.text((marge, y + 14), titre, fill="#1A1A1A", font=police)
            x = marge
            for im in r:
                planche.paste(im, (x, y + h_etiq))
                x += im.width + marge
            y += max(i.height for i in r) + h_etiq + marge
        planche.save(sortie)


def mp4(blocs, sortie, famille=None):
    """(Cloud) Chaque variante en petite vidéo, puis côte à côte avec sa lettre et son nom au-dessus."""
    from PIL import Image, ImageDraw
    with tempfile.TemporaryDirectory() as tmp:
        videos = []
        for i, b in enumerate(blocs):
            v = b["visuels"][0]
            debut, fin = v.get("boucle", [0, None])
            videos.append({"props": v["props"], "debut": debut, "fin": fin, "sortie": os.path.join(tmp, f"{i}.mp4")})
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
            json.dump({"composition": "Signature", "echelle": 0.4, "videos": videos}, f, ensure_ascii=False)
        try:
            subprocess.run([chemins.commande("node"), os.path.join(chemins.REMOTION, "scripts", "rendre_videos.mjs"), f.name],
                           cwd=chemins.REMOTION, check=True)
        finally:
            os.remove(f.name)
        # bandeau titre de chaque colonne (432 px de large = 1080 x 0,4)
        entrees, filtres = [], []
        for i, b in enumerate(blocs):
            etiq = os.path.join(tmp, f"t{i}.png")
            im = Image.new("RGB", (432, 70), "#FFFFFF")
            titre = " — ".join(x for x in (b.get("lettre"), b.get("nom")) if x)
            ImageDraw.Draw(im).text((16, 16), titre, fill="#1A1A1A", font=police_pil(30, famille))
            im.save(etiq)
            entrees += ["-i", videos[i]["sortie"], "-i", etiq]
            filtres.append(f"[{2*i+1}:v][{2*i}:v]vstack[c{i}]")
        n = len(blocs)
        pile = "".join(f"[c{i}]" for i in range(n)) + (f"hstack=inputs={n}:shortest=1" if n > 1 else "null") + ",pad=iw+16*" + str(n + 1) + ":ih+32:(ow-iw)/2:16:white,format=yuv420p[v]"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entrees, "-filter_complex", ";".join(filtres) + ";" + pile,
                        "-map", "[v]", "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", sortie], check=True)


# ------------------------------------------------------------------ programme
def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["page", "png", "mp4", "video", "decouverte"])
    p.add_argument("args", nargs="*")
    p.add_argument("--nom")
    p.add_argument("--sortie")
    p.add_argument("--studio")
    a = p.parse_args()
    studio = os.path.abspath(a.studio) if a.studio else chemins.trouver_projet()

    if a.action == "video":
        os.makedirs(os.path.dirname(VIDEO_ELLE), exist_ok=True)
        if not a.args:
            if os.path.exists(VIDEO_ELLE):
                os.remove(VIDEO_ELLE)
            print("Aperçus : fond neutre dans ses couleurs.")
            return
        # 5 s de sa vidéo, recadrées en vertical 1080 x 1920 au centre, 30 i/s (le son n'est pas utilisé)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", a.args[0], "-t", "6", "-an", "-vf",
                        "fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,format=yuv420p",
                        "-c:v", "libx264", "-crf", "20", VIDEO_ELLE], check=True)
        print(f"Aperçus : sa vidéo ({VIDEO_ELLE})")
        return

    if a.action == "decouverte":
        style = style_de_base(studio)
        dossier = chemins.dossier(studio, "travail", "decouverte")
        os.makedirs(dossier, exist_ok=True)
        modele = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "modeles", "decouverte.json"), encoding="utf-8"))
        mots = mots_fixes(modele.pop("texte"), debut=2.6, pas=0.3)
        effets = {"video": fond_video(style), "duree": 9.6, "mots": mots, **modele}
        json.dump(effets, open(os.path.join(dossier, "effets.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"Projet de découverte : {dossier}")
        return

    type_, fichier = a.args[0], a.args[1]
    d = json.load(open(fichier, encoding="utf-8"))
    blocs = {"duos": lambda: blocs_duos(d), "carrousels": lambda: blocs_carrousels(d), "planche": lambda: blocs_planche(d),
             "styles": lambda: blocs_styles(d, studio)}[type_]()
    if a.action == "page":
        # la planche garde son propre sous-titre (« Direction artistique · version 1 ») : la page n'en reprend pas
        page = {k: d[k] for k in ("titre", "sousTitre", "question", "colonnes") if k in d and not (type_ == "planche" and k == "sousTitre")}
        if type_ == "planche":
            page.setdefault("titre", "Ta planche de direction artistique")
        page["blocs"] = blocs
        dossier = chemins.dossier(studio, "apercus", "pages")
        os.makedirs(dossier, exist_ok=True)
        chemin = os.path.join(dossier, f"{a.nom or type_}.json")
        json.dump(page, open(chemin, "w", encoding="utf-8"), ensure_ascii=False)
        print(f"Page prête : /apercus?page={a.nom or type_}")
    else:
        famille = (d.get("polices") or {}).get("titre") or style_de_base(studio)["polices"]["titre"]
        if a.action == "mp4":
            mp4(blocs, os.path.abspath(a.sortie), famille)
            print(f"Vidéo : {os.path.abspath(a.sortie)}")
        else:
            png(blocs, os.path.abspath(a.sortie), famille)
            print(f"Image : {os.path.abspath(a.sortie)}")


if __name__ == "__main__":
    main()
