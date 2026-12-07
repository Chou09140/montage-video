# Pose les réglages du kit dans le dossier de la cliente, SANS rien écraser (le kit Montage peut déjà y être) :
# - .claude/settings.json : ajoute les autorisations des commandes du kit à celles qui existent ;
# - CLAUDE.md : le crée s'il n'existe pas, sinon y ajoute la partie « Kit Carrousel » (une seule fois) ;
# - crée les dossiers Carrousels, Stories, Photos, Ma marque, Direction artistique s'ils manquent.
# Usage : ~/studio-outils/python/bin/python -I .studio/carrousel/outils/reglages.py   (depuis son dossier)
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402

MODELES = os.path.join(os.path.dirname(chemins.ICI), "modeles")
DEBUT, FIN = "<!-- kit-carrousel -->", "<!-- /kit-carrousel -->"


def main():
    studio = chemins.studio()

    reglages = os.path.join(studio, ".claude", "settings.json")
    actuel = json.load(open(reglages, encoding="utf-8")) if os.path.exists(reglages) else {}
    ajout = json.load(open(os.path.join(MODELES, "settings.json"), encoding="utf-8"))["permissions"]["allow"]
    autorises = actuel.setdefault("permissions", {}).setdefault("allow", [])
    nouveaux = [a for a in ajout if a not in autorises]
    autorises.extend(nouveaux)
    with open(reglages, "w", encoding="utf-8") as f:
        json.dump(actuel, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"  ✓ autorisations du kit ({len(nouveaux)} ajoutées)")

    fiche = os.path.join(studio, "CLAUDE.md")
    partie = open(os.path.join(MODELES, "CLAUDE-partie.md"), encoding="utf-8").read().strip()
    if not os.path.exists(fiche):
        texte = open(os.path.join(MODELES, "CLAUDE-studio.md"), encoding="utf-8").read().rstrip()
        open(fiche, "w", encoding="utf-8").write(f"{texte}\n\n{DEBUT}\n{partie}\n{FIN}\n")
        print("  ✓ fiche CLAUDE.md créée")
    elif DEBUT not in open(fiche, encoding="utf-8").read():
        open(fiche, "a", encoding="utf-8").write(f"\n\n{DEBUT}\n{partie}\n{FIN}\n")
        print("  ✓ partie « Kit Carrousel » ajoutée à la fiche CLAUDE.md (rien d'autre n'a changé)")
    else:
        print("  ✓ fiche CLAUDE.md déjà à jour")

    for cle in ("carrousels", "stories", "photos", "marque", "da"):
        os.makedirs(chemins.dossier(studio, cle), exist_ok=True)
    print("  ✓ dossiers Carrousels, Stories, Photos, Ma marque, Direction artistique")


if __name__ == "__main__":
    main()
