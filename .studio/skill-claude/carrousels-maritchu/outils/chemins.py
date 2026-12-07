# Où se trouvent les choses, pour tous les outils du kit Carrousel.
#
# - Le dossier de la cliente (ex. « Création de contenu » sur son Bureau) est celui qui contient
#   .claude/skills/studio-carrousel. On le retrouve en remontant depuis le dossier courant.
#   Le kit Montage peut être installé dans le même dossier : on partage alors « Ma marque » et « Direction artistique ».
# - Python et les polices vivent HORS du Bureau, dans ~/studio-outils (le Bureau est souvent synchronisé avec
#   iCloud ou OneDrive). Même dossier que le kit Montage : ce qui est déjà installé sert aux deux.
import os

WINDOWS = os.name == "nt"
OUTILS = os.path.expanduser(os.environ.get("STUDIO_OUTILS", "~/studio-outils"))
ICI = os.path.dirname(os.path.abspath(__file__))
PYTHON = os.path.join(OUTILS, "python", "Scripts", "python.exe") if WINDOWS else os.path.join(OUTILS, "python", "bin", "python")
POLICES = os.path.join(OUTILS, "polices")
# les polices déjà téléchargées par le kit Montage servent aussi
DOSSIERS_POLICES = [POLICES, os.path.join(OUTILS, "moteur", "remotion", "public", "fonts")]

# Les sous-dossiers du dossier de la cliente (noms en clair : c'est elle qui les voit).
DOSSIERS = {
    "carrousels": ("Carrousels",),
    "stories": ("Stories",),
    "photos": ("Photos",),
    "da": ("Direction artistique",),
    "marque": ("Ma marque",),
    "apercus": (".studio", "carrousel", "apercus"),
}


def studio(depart=None):
    """Le dossier de la cliente : on remonte jusqu'à celui qui contient .claude/skills/studio-carrousel."""
    d = os.path.abspath(depart or os.getcwd())
    while True:
        if os.path.isdir(os.path.join(d, ".claude", "skills", "studio-carrousel")):
            return d
        parent = os.path.dirname(d)
        if parent == d:
            raise SystemExit("Je ne trouve pas le dossier du kit (celui qui contient .claude/skills/studio-carrousel).")
        d = parent


def dossier(projet, cle, *suite):
    return os.path.join(projet, *DOSSIERS[cle], *suite)


def fichier_da(projet):
    """Sa DA : celle du kit Carrousel, sinon celle du kit Montage (même cliente, même dossier)."""
    for chemin in (dossier(projet, "da", "ma-da.json"),
                   os.path.join(projet, ".claude", "skills", "mon-style", "style.json")):
        if os.path.exists(chemin):
            return chemin
    raise SystemExit("Pas encore de DA (Direction artistique/ma-da.json) : fais d'abord l'étape de la DA.")
