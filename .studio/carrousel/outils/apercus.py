# Ce que la cliente choisit en le VOYANT : ses polices, ses couleurs, sa planche de DA, puis les 3 propositions de
# chaque carrousel ou set de stories. Tout s'affiche dans la fenêtre de droite (serveur.py, page /?page=<nom>),
# l'un au-dessous de l'autre ; elle peut zoomer et se déplacer. La page se met à jour seule quand on la réécrit.
#
# Usage : ~/studio-outils/python/bin/python -I apercus.py <action> …   (depuis son dossier)
#   duos <demande.json>          3 duos de polices (A, B, C), chacun sur une couverture, une slide et une story
#   couleurs <demande.json>      3 palettes (A, B, C), chacune sur 3 slides et une story
#   planche <demande.json> [--sortie "Direction artistique/planche-da.png"]   sa planche de DA
#   propositions <dossier>       rend A.json, B.json, C.json du dossier (carrousel ou stories) : les 3 propositions
#   choisir <dossier> <lettre>   la proposition choisie, en images à poster, dans <dossier> (slide-01.png… + legende.txt)
#   Option commune : --nom <page> (par défaut : le nom de l'action, ou « propositions »).
#
# Les demandes (.json) :
#   duos      {"marque", "palette": {fond, doux, fonce, accent, surAccent, nuance}, "titre": "un vrai titre pour elle *avec* un mot.",
#              "texte": "une phrase [surlignée].", "duos": [{"lettre": "A", "nom": "…", "lignes": ["…"], "titre": "Police", "texte": "Police", "accent": "Police"}]}
#   couleurs  {"marque", "polices": {titre, texte, accent}, "slides": [3 slides du carrousel], "story": {une story « uni »},
#              "palettes": [{"lettre": "A", "nom": "…", "lignes": ["…"], fond, doux, fonce, accent, surAccent, nuance}]}
#   planche   {"marque": "Léa *Yoga*", "sousTitre": "Direction artistique · version 1", "couleurs": [{"nom", "hex", "role", "part", "usage"}],
#              "polices": {titre, texte, accent}, "exempleTitre": "Ton yoga, *enfin* chez toi.", "regles": ["…"]}
#              (la palette et les polices sont lues dans sa DA)
#   proposition (A.json, B.json, C.json) : un contenu de fabriquer.py, plus "nom" et "lignes" (ce qui change dans
#              cette proposition, en mots simples) pour la fenêtre.
# Champs facultatifs de toutes les pages : "titre", "sousTitre".
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402
import fabriquer as fab  # noqa: E402
import polices as gf  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402


def lire(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def ecrire_page(studio, nom, page):
    d = Path(chemins.dossier(studio, "apercus", "pages"))
    d.mkdir(parents=True, exist_ok=True)
    page["ecrit"] = time.time()
    (d / f"{nom}.json").write_text(json.dumps(page, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"✓ page « {nom} » prête : ouvre /?page={nom}")


def enregistrer(studio, images, dossier):
    """Range les images et renvoie leurs chemins relatifs au dossier de la cliente (pour la fenêtre)."""
    dossier.mkdir(parents=True, exist_ok=True)
    rel = []
    for nom, img in images:
        img.save(dossier / nom)
        rel.append(os.path.relpath(dossier / nom, studio).replace(os.sep, "/"))
    return rel


def da_essai(marque, palette, polices_):
    return {"marque": marque, "couleurs": {"fond": palette["fond"], "doux": palette["doux"], "fonce": palette["fonce"],
                                            "accent": palette["accent"], "surAccent": palette.get("surAccent", "#FFFFFF"),
                                            "nuance": palette.get("nuance", palette["fonce"])},
            "polices": polices_}


def couleurs_page(da):
    c = da["couleurs"]
    return {"fond": c["fond"], "fonce": c["fonce"], "accent": c["accent"], "surAccent": c["surAccent"]}


# ------------------------------------------------------------------ duos de polices
def duos(studio, d, nom):
    images_dir = Path(chemins.dossier(studio, "apercus", "images", nom))
    rangees = []
    for duo in d["duos"]:
        pol_ = {"titre": duo["titre"], "texte": duo["texte"], "accent": duo.get("accent") or duo["titre"]}
        gf.main(list(dict.fromkeys(pol_.values())))
        da = da_essai(d.get("marque", ""), d["palette"], pol_)
        pol = fab.Polices(chemins.DOSSIERS_POLICES, da)
        carrousel = {"format": "carrousel", "slides": [
            {"modele": "texte", "grand": True, "titre": d["titre"]},
            {"modele": "texte", "fond": "doux", "titre": d.get("titre2", d["titre"]), "texte": d["texte"]}]}
        story = {"format": "stories", "slides": [{"modele": "uni", "fond": "fonce", "titre": d["titre"], "texte": d["texte"]}]}
        imgs = fab.rendre(carrousel, da, pol, None) + [("story.png", fab.rendre(story, da, pol, None)[0][1])]
        rangees.append({"lettre": duo["lettre"], "nom": duo.get("nom") or f"{pol_['titre']} + {pol_['texte']}",
                        "lignes": duo.get("lignes", []), "images": enregistrer(studio, imgs, images_dir / duo["lettre"])})
    ecrire_page(studio, nom, {"titre": d.get("titre_page", "Choisis tes polices"), "sousTitre": d.get("sousTitre", ""),
                              "rangees": rangees, "couleurs": couleurs_page(da)})


# ------------------------------------------------------------------ palettes de couleurs
def couleurs(studio, d, nom):
    gf.main(list(dict.fromkeys(v for v in d["polices"].values() if v)))
    images_dir = Path(chemins.dossier(studio, "apercus", "images", nom))
    rangees = []
    for p in d["palettes"]:
        da = da_essai(d.get("marque", ""), p, d["polices"])
        pol = fab.Polices(chemins.DOSSIERS_POLICES, da)
        imgs = fab.rendre({"format": "carrousel", "slides": d["slides"]}, da, pol, None)
        if d.get("story"):
            imgs.append(("story.png", fab.rendre({"format": "stories", "slides": [d["story"]]}, da, pol, None)[0][1]))
        rangees.append({"lettre": p["lettre"], "nom": p.get("nom", ""), "lignes": p.get("lignes", []),
                        "pastilles": [p["fond"], p["doux"], p["fonce"], p["accent"]],
                        "images": enregistrer(studio, imgs, images_dir / p["lettre"])})
    ecrire_page(studio, nom, {"titre": d.get("titre_page", "Choisis tes couleurs"), "sousTitre": d.get("sousTitre", ""),
                              "rangees": rangees})


# ------------------------------------------------------------------ planche de DA
def image_planche(d, da, pol):
    c = da["couleurs"]
    L, M = 1600, 110
    P = Image.new("RGB", (L, 3000), c["fond"])  # recadrée à la fin sur ce qui est dessiné
    dr = ImageDraw.Draw(P, "RGBA")
    teinte = fab.teintes(da, "fond")
    y = 120
    marque = fab.Bloc(d.get("marque") or da.get("marque", ""), "titre", 130, L - 2 * M, pol)
    marque.dessiner(dr, M, y, c["fonce"], teinte)
    y += marque.hauteur + 10
    dr.text((M, y + 30), d.get("sousTitre", "Direction artistique"), font=pol.get("texte", 34, 400), fill=c["nuance"], anchor="ls")
    y += 110

    def section(titre, y):
        fab.espace_lettres(dr, M, y, titre.upper(), pol.get("texte", 24, 600), c["nuance"], 3)
        dr.line([(M, y + 22), (L - M, y + 22)], fill=fab.rgba(c["nuance"], 80), width=2)
        return y + 70

    # les couleurs : une pastille par couleur, avec son nom, son code, sa part et son usage
    y = section("Couleurs", y)
    cases = d.get("couleurs") or [{"nom": k, "hex": v, "usage": ""} for k, v in c.items() if k != "surAccent"]
    n = len(cases)
    w = (L - 2 * M - (n - 1) * 30) / n
    for i, case in enumerate(cases):
        x = M + i * (w + 30)
        dr.rounded_rectangle([x, y, x + w, y + 200], 28, fill=case["hex"], outline=fab.rgba(c["fonce"], 40), width=2)
        f1, f2 = pol.get("texte", 28, 600), pol.get("texte", 22, 400)
        dr.text((x + 4, y + 244), case["nom"], font=f1, fill=c["fonce"], anchor="ls")
        dr.text((x + 4, y + 280), case["hex"].upper() + (f"  ·  {case['part']} %" if case.get("part") else ""), font=f2, fill=c["nuance"], anchor="ls")
        for k, ligne in enumerate(couper(case.get("usage", ""), f2, w - 8)[:2]):
            dr.text((x + 4, y + 314 + k * 30), ligne, font=f2, fill=c["nuance"], anchor="ls")
    y += 420

    # les polices, chacune écrite dans sa police
    y = section("Polices", y)
    noms = {"titre": "Titres", "texte": "Textes", "accent": "Mot d'accent"}
    for role in ("titre", "texte", "accent"):
        famille = da["polices"].get(role)
        if not famille:
            continue
        f = pol.get(role, 64, None if role == "titre" else (500 if role == "accent" else 400), role == "accent")
        dr.text((M, y + 60), famille, font=f, fill=c["fonce"], anchor="ls")
        dr.text((L - M, y + 56), noms[role], font=pol.get("texte", 26, 500), fill=c["nuance"], anchor="rs")
        y += 100
    y += 40

    # un exemple de couverture à droite, ses règles à gauche
    y = section("Exemple et règles", y)
    slide = fab.slide_texte({"grand": True, "titre": d.get("exempleTitre", "Ton titre, *ici*.")}, da, pol, 1350, 1, 1)
    slide = slide.resize((560, 700), Image.LANCZOS)
    masque = Image.new("L", slide.size, 0)
    ImageDraw.Draw(masque).rounded_rectangle([0, 0, 559, 699], 24, fill=255)
    P.paste(slide, (L - M - 560, int(y)), masque)
    dr.rounded_rectangle([L - M - 560, y, L - M, y + 700], 24, outline=fab.rgba(c["fonce"], 40), width=2)
    yr = y + 10
    f = pol.get("texte", 30, 400)
    for i, regle in enumerate(d.get("regles", []), 1):
        dr.ellipse([M, yr, M + 44, yr + 44], fill=c["accent"])
        dr.text((M + 22, yr + 23), str(i), font=pol.get("texte", 24, 600), fill=c["surAccent"], anchor="mm")
        lignes = couper(regle, f, L - 2 * M - 640 - 70) or [""]
        for k, ligne in enumerate(lignes):
            dr.text((M + 70, yr + 32 + k * 42), ligne, font=f, fill=c["fonce"], anchor="ls")
        yr += 42 * len(lignes) + 40
    y += 700 + 100
    return P.crop((0, 0, L, int(y)))


def couper(texte, f, largeur):
    lignes, ligne = [], ""
    for mot in texte.split():
        essai = (ligne + " " + mot).strip()
        if f.getlength(essai) > largeur and ligne:
            lignes.append(ligne)
            ligne = mot
        else:
            ligne = essai
    return lignes + ([ligne] if ligne else [])


def planche(studio, d, nom, sortie):
    da, pol = fab.da_et_polices(da=chemins.fichier_da(studio))
    if d.get("polices"):
        da["polices"] = {**da["polices"], **d["polices"]}
    gf.main(list(dict.fromkeys(v for v in da["polices"].values() if v)))
    img = image_planche(d, da, pol)
    rel = enregistrer(studio, [("planche.png", img)], Path(chemins.dossier(studio, "apercus", "images", nom)))
    if sortie:
        Path(sortie).parent.mkdir(parents=True, exist_ok=True)
        img.save(sortie)
        print(f"✓ planche enregistrée : {sortie}")
    ecrire_page(studio, nom, {"titre": "Ta planche de DA", "rangees": [{"lettre": "", "nom": "", "images": rel, "large": True}],
                              "couleurs": couleurs_page(da)})


# ------------------------------------------------------------------ propositions A, B, C
def propositions(studio, dossier, nom):
    dossier = Path(dossier).resolve()
    da, pol = fab.da_et_polices(da=chemins.fichier_da(studio))
    gf.main(list(dict.fromkeys([v for v in da["polices"].values() if v] + ["Caveat"])))  # Caveat : les annotations
    rangees, fmt = [], "carrousel"
    for lettre in "ABCDE":
        f = dossier / f"{lettre}.json"
        if not f.exists():
            continue
        contenu = lire(f)
        fmt = contenu.get("format", "carrousel")
        imgs = fab.rendre(contenu, da, pol, fab.dossier_photos(contenu, f), reperes=True)
        rangees.append({"lettre": lettre, "nom": contenu.get("nom", ""), "lignes": contenu.get("lignes", []),
                        "images": enregistrer(studio, imgs, dossier / lettre)})
    if not rangees:
        raise SystemExit(f"Aucune proposition (A.json, B.json, C.json) dans {dossier}")
    sujet = dossier.parent.name if dossier.name == "propositions" else dossier.name
    sujet = re.sub(r"^\d{4}-\d\d-\d\d\s*", "", sujet)  # « 2026-10-29 mon sujet » → « mon sujet »
    ecrire_page(studio, nom, {"titre": ("Ton carrousel" if fmt == "carrousel" else "Ton set de stories") + f" : {sujet}",
                              "sousTitre": "Trois propositions, l'une au-dessous de l'autre. Zoome et déplace-toi librement.",
                              "rangees": rangees, "couleurs": couleurs_page(da), "format": fmt})


def choisir(studio, dossier, lettre):
    """Les images à poster, sans les repères des stickers, rangées à côté du dossier des propositions."""
    dossier = Path(dossier).resolve()
    f = dossier / f"{lettre.upper()}.json"
    contenu = lire(f)
    da, pol = fab.da_et_polices(da=chemins.fichier_da(studio))
    final = dossier.parent if dossier.name == "propositions" else dossier
    for ancien in list(final.glob("slide-*.png")) + list(final.glob("story-*.png")):
        ancien.unlink()  # les images d'un choix précédent (fabriquées par ce même outil)
    imgs = fab.rendre(contenu, da, pol, fab.dossier_photos(contenu, f), reperes=False)
    for n, img in imgs:
        img.save(final / n)
    if contenu.get("legende"):
        (final / "legende.txt").write_text(contenu["legende"] + "\n", encoding="utf-8")
    if contenu.get("format") == "stories":
        # ce qu'elle ajoute elle-même dans Instagram (les stickers ne peuvent pas être dans l'image)
        lignes = ["Poste tes stories une par une, dans l'ordre (story-01 d'abord).", ""]
        for i, s in enumerate(contenu["slides"], 1):
            if s.get("sticker"):
                quoi = f" : {s['stickerTexte']}" if s.get("stickerTexte") else ""
                lignes.append(f"Story {i} : ajoute le sticker {s['sticker'].capitalize()} dans l'espace laissé libre{quoi}.")
        (final / "a-faire.txt").write_text("\n".join(lignes) + "\n", encoding="utf-8")
    print(f"✓ {len(imgs)} images prêtes à poster dans {final}")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["duos", "couleurs", "planche", "propositions", "choisir"])
    p.add_argument("cible")
    p.add_argument("lettre", nargs="?")
    p.add_argument("--nom")
    p.add_argument("--sortie")
    a = p.parse_args()
    studio = chemins.studio()
    nom = a.nom or ("propositions" if a.action == "propositions" else a.action)
    if a.action == "duos":
        duos(studio, lire(a.cible), nom)
    elif a.action == "couleurs":
        couleurs(studio, lire(a.cible), nom)
    elif a.action == "planche":
        planche(studio, lire(a.cible), nom, a.sortie)
    elif a.action == "propositions":
        propositions(studio, a.cible, nom)
    else:
        if not a.lettre:
            raise SystemExit("Dis quelle proposition : A, B ou C.")
        choisir(studio, a.cible, a.lettre)


if __name__ == "__main__":
    main()
