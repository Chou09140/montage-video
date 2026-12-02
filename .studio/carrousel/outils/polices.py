# Télécharge les polices Google Fonts de la cliente (licences libres), toutes les graisses, droites et italiques.
# Usage : ~/studio-outils/python/bin/python -I polices.py "Montserrat" "Lora" ...
# Range chaque fichier dans ~/studio-outils/polices/ (« Lora-700-italique.ttf ») : c'est là que les outils les cherchent.
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402

GRAISSES = "300,400,500,600,700,800,900,300i,400i,500i,600i,700i,800i,900i"


def nom_fichier(famille):
    return re.sub(r"[^A-Za-z0-9]", "", famille)


def deja_la(famille):
    nom = nom_fichier(famille)
    return any(f.startswith(nom + "-") and f.endswith(".ttf")
               for d in chemins.DOSSIERS_POLICES if os.path.isdir(d) for f in os.listdir(d))


def lire(url):
    # sans navigateur, Google Fonts renvoie des fichiers .ttf, lisibles par Pillow
    req = urllib.request.Request(url, headers={"User-Agent": "python-urllib/3"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def telecharger(famille):
    if deja_la(famille):
        return 0
    os.makedirs(chemins.POLICES, exist_ok=True)
    try:
        css = lire(f"https://fonts.googleapis.com/css?family={urllib.parse.quote(famille)}:{GRAISSES}").decode()
    except urllib.error.HTTPError:
        raise SystemExit(f"« {famille} » n'existe pas sur Google Fonts (vérifie l'orthographe exacte sur fonts.google.com).")
    n = 0
    for bloc in re.findall(r"@font-face\s*\{([^}]*)\}", css):
        style = re.search(r"font-style:\s*(\w+)", bloc).group(1)
        graisse = int(re.search(r"font-weight:\s*(\d+)", bloc).group(1))
        url = re.search(r"url\(([^)]+)\)", bloc).group(1)
        chemin = os.path.join(chemins.POLICES, f"{nom_fichier(famille)}-{graisse}{'-italique' if style == 'italic' else ''}.ttf")
        if not os.path.exists(chemin):
            open(chemin, "wb").write(lire(url))
            n += 1
    return n


def main(familles=None):
    for f in familles if familles is not None else sys.argv[1:]:
        n = telecharger(f)
        print(f"✓ {f}" + (f" ({n} fichiers)" if n else " (déjà là)"))


if __name__ == "__main__":
    main()
