# Où se trouvent les choses, pour tous les outils du studio.
#
# - Les outils lourds (Python + torch, modèle Whisper, moteur Remotion avec ses modules) vivent HORS du Bureau,
#   dans ~/studio-outils (ou le dossier donné par la variable STUDIO_OUTILS) : le Bureau est souvent
#   synchronisé avec iCloud, qui n'aime pas les gros dossiers.
# - Le projet de la cliente est SON dossier (ex. « Création de contenu » sur le Bureau), celui qui contient
#   .claude/skills/studio-montage. On le retrouve en remontant depuis un fichier ou le dossier courant.
#   Ses sous-dossiers ont des noms en clair (DOSSIERS ci-dessous) ; la mécanique est rangée dans .studio/.
import json
import os
import shutil
import sys

WINDOWS = os.name == "nt"

# Windows écrit dans la fenêtre de Claude en « cp1252 », qui ne connaît pas « ✓ », « → » ni « ’ » :
# sans ça, un simple message fait planter l'outil. (-I ignore PYTHONUTF8, d'où le réglage ici.)
if WINDOWS:
    for flux in (sys.stdout, sys.stderr):
        if hasattr(flux, "reconfigure"):
            flux.reconfigure(encoding="utf-8", errors="replace")

OUTILS = os.path.expanduser(os.environ.get("STUDIO_OUTILS", "~/studio-outils"))
MOTEUR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
REMOTION = os.path.join(MOTEUR, "remotion")
PUBLIC = os.path.join(REMOTION, "public")
PYTHON = os.path.join(OUTILS, "python", "Scripts", "python.exe") if WINDOWS else os.path.join(OUTILS, "python", "bin", "python")
MODELE_WHISPER = os.path.join(OUTILS, "modeles", "ggml-large-v3-turbo-q5_0.bin")
CLE_ELEVENLABS = os.path.join(OUTILS, "elevenlabs_key.txt")
CONFIG = os.path.join(OUTILS, "studio.json")

# Les sous-dossiers du dossier de la cliente (mêmes noms dans editeur/serveur.mjs et dans le skill).
DOSSIERS = {
    "rushs": ("Montage", "1. Vidéos brutes"),
    "inspirations": ("Montage", "2. Inspirations"),
    "bruitages": ("Montage", "3. Bruitages"),
    "travail": ("Montage", "En cours"),
    "exports": ("Montage", "Vidéos finies"),
    "da": ("Direction artistique",),
    "marque": ("Ma marque",),
    "scripts": ("Scripts",),
    "apercus": (".studio", "apercus"),
}


# Studios installés avec le kit d'avant le 29/10/2026 (dossiers rushs/, travail/, exports/, ma-marque/…)
ANCIENS_DOSSIERS = {"rushs": ("rushs",), "inspirations": ("inspirations",), "bruitages": ("bruitages",),
                    "travail": ("travail",), "exports": ("exports",), "da": ("ma-marque",), "marque": ("ma-marque",),
                    "scripts": ("scripts",), "apercus": ("ma-marque", "apercus")}


def dossier(projet, cle, *suite):
    """Chemin d'un sous-dossier du dossier de la cliente, ex. dossier(projet, "travail", "ma-video")."""
    noms = ANCIENS_DOSSIERS if os.path.isdir(os.path.join(projet, "ma-marque")) else DOSSIERS
    return os.path.join(projet, *noms[cle], *suite)

# Mac : ffmpeg-full (avec libass et rubberband) d'abord, puis Homebrew (Apple Silicon puis Intel).
# Windows : ffmpeg et whisper.cpp sont rangés dans ~/studio-outils, Node.js est installé par winget.
if WINDOWS:
    CHEMINS_OUTILS = [os.path.join(OUTILS, "ffmpeg", "bin"), os.path.join(OUTILS, "whisper"),
                      os.path.join(os.environ.get("ProgramFiles", r"C:\Program Files"), "nodejs")]
else:
    CHEMINS_OUTILS = ["/opt/homebrew/opt/ffmpeg-full/bin", "/usr/local/opt/ffmpeg-full/bin", "/opt/homebrew/bin", "/usr/local/bin"]
os.environ["PATH"] = os.pathsep.join(CHEMINS_OUTILS + [os.environ.get("PATH", "")])


def commande(nom):
    """Chemin d'un programme (sous Windows, npx s'appelle npx.cmd)."""
    return shutil.which(nom + ".cmd" if WINDOWS and nom in ("npx", "npm") else nom) or nom


def est_projet(d):
    return os.path.isdir(os.path.join(d, ".claude", "skills", "studio-montage"))


def trouver_projet(depart=None):
    """Dossier du projet de la cliente : en remontant depuis `depart`, sinon celui noté à l'installation."""
    if os.environ.get("STUDIO_PROJET"):
        return os.path.abspath(os.path.expanduser(os.environ["STUDIO_PROJET"]))
    d = os.path.abspath(depart or os.getcwd())
    if os.path.isfile(d):
        d = os.path.dirname(d)
    while True:
        if est_projet(d):
            return d
        parent = os.path.dirname(d)
        if parent == d:
            break
        d = parent
    if os.path.exists(CONFIG):
        return json.load(open(CONFIG, encoding="utf-8-sig"))["projet"]  # utf-8-sig : fichier écrit par PowerShell
    raise SystemExit("Je ne trouve pas le dossier du studio (celui qui contient .claude/skills/studio-montage).")


def style_du_projet(projet):
    """Le style.json du skill de style de la cliente (créé à l'étape « mon style »)."""
    chemin = os.path.join(projet, ".claude", "skills", "mon-style", "style.json")
    if not os.path.exists(chemin):
        raise SystemExit("Le style n'est pas encore créé (.claude/skills/mon-style/style.json). Fais d'abord l'étape « mon style ».")
    return chemin
