# Télécharge les polices Google Fonts de la cliente pour le moteur et l'éditeur (licences libres).
# Usage : ~/studio-outils/python/bin/python -I polices.py "Montserrat" "Lora" ...
# Range chaque graisse dans remotion/public/fonts/ et tient la liste à jour dans polices.json
# (lu par le moteur et par l'éditeur au chargement).
import json
import os
import re
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402

DOSSIER = os.path.join(chemins.PUBLIC, "fonts")
LISTE = os.path.join(DOSSIER, "polices.json")
GRAISSES = "300,400,500,600,700,800,900,300i,400i,500i,600i,700i,800i,900i"


def lire(url):
    # sans navigateur, Google Fonts renvoie des fichiers .ttf (lisibles partout, y compris par Remotion)
    req = urllib.request.Request(url, headers={"User-Agent": "python-urllib/3"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def telecharger(famille):
    try:
        css = lire(f"https://fonts.googleapis.com/css?family={urllib.parse.quote(famille)}:{GRAISSES}").decode()
    except urllib.error.HTTPError:
        raise SystemExit(f"« {famille} » n'existe pas sur Google Fonts (vérifie l'orthographe exacte sur fonts.google.com).")
    faces = []
    for bloc in re.findall(r"@font-face\s*\{([^}]*)\}", css):
        style = re.search(r"font-style:\s*(\w+)", bloc).group(1)
        graisse = int(re.search(r"font-weight:\s*(\d+)", bloc).group(1))
        url = re.search(r"url\(([^)]+)\)", bloc).group(1)
        nom = f"{re.sub(r'[^A-Za-z0-9]', '', famille)}-{graisse}{'-italique' if style == 'italic' else ''}.ttf"
        chemin = os.path.join(DOSSIER, nom)
        if not os.path.exists(chemin):
            open(chemin, "wb").write(lire(url))
        faces.append({"famille": famille, "fichier": f"fonts/{nom}", "style": style, "graisse": graisse})
    if not faces:
        raise SystemExit(f"Aucun fichier trouvé pour « {famille} ».")
    return faces


def main():
    os.makedirs(DOSSIER, exist_ok=True)
    liste = json.load(open(LISTE, encoding="utf-8")) if os.path.exists(LISTE) else []
    for famille in sys.argv[1:]:
        faces = telecharger(famille)
        liste = [f for f in liste if f["famille"] != famille] + faces
        graisses = sorted({f["graisse"] for f in faces})
        italique = any(f["style"] == "italic" for f in faces)
        print(f"✓ {famille} : graisses {graisses[0]} à {graisses[-1]}{', avec italique' if italique else ', sans italique'}")
    json.dump(liste, open(LISTE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
