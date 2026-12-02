#!/bin/zsh
# Installation du kit Carrousel sur Mac (léger : pas de vidéo, donc ni Homebrew ni gros téléchargements).
# Chaque étape peut être relancée sans risque : ce qui est déjà installé est sauté.
#
# Usage : zsh .studio/carrousel/outils/installer-mac.sh <étape>   (depuis le dossier de la cliente)
#   verifier   ce qui est déjà là, ce qui manque (ne change rien)
#   python     Python du studio + Pillow (le dessinateur d'images), dans ~/studio-outils/python  (1 à 3 min)
#   reglages   autorisations des commandes du kit et fiche CLAUDE.md du dossier (sans rien écraser)
#
# Si le kit Montage est déjà installé, son Python sert aussi ici : on y ajoute seulement Pillow s'il manque.
set -e
setopt null_glob
ICI="${0:A:h}"
OUTILS="${STUDIO_OUTILS:-$HOME/studio-outils}"
PY="$OUTILS/python/bin/python"
mkdir -p "$OUTILS"

ok()     { print -r -- "  ✓ $1"; }
manque() { print -r -- "  ✗ $1"; }

case "$1" in

verifier)
  echo "Mac : $(sw_vers -productVersion), processeur $(uname -m) ($( [[ $(uname -m) == arm64 ]] && echo 'Apple Silicon' || echo 'Intel'))"
  echo "Espace libre : $(df -h "$HOME" | awk 'NR==2{print $4}') (il faut environ 300 Mo)"
  if [[ -x $PY ]] && "$PY" -c "import PIL" 2>/dev/null; then ok "Python du studio, avec Pillow"
  elif [[ -x $PY ]]; then manque "Pillow (le Python du studio est là, il manque juste Pillow)"
  else manque "Python du studio"; fi
  n=$(ls "$OUTILS/polices" "$OUTILS/moteur/remotion/public/fonts" 2>/dev/null | grep -c '\.ttf$' || true)
  echo "  · polices déjà téléchargées : $n fichiers (les siennes arrivent pendant sa DA)"
  ;;

python)
  if [[ ! -x $PY ]]; then
    # uv : un petit installateur qui télécharge Python tout seul, sans mot de passe
    UVDIR="${UV_INSTALL_DIR:-$HOME/.local/bin}"
    UV="$(command -v uv || true)"
    [[ -z $UV && -x $UVDIR/uv ]] && UV="$UVDIR/uv"
    if [[ -z $UV ]]; then
      echo "→ installation de l'installateur Python (uv)…"
      curl -LsSf https://astral.sh/uv/install.sh | env UV_NO_MODIFY_PATH=1 UV_INSTALL_DIR="$UVDIR" sh >/dev/null
      UV="$UVDIR/uv"
    fi
    echo "→ installation de Python 3.12…"
    "$UV" venv --quiet --seed --python 3.12 "$OUTILS/python"
  fi
  "$PY" -c "import PIL" 2>/dev/null || { echo "→ installation de Pillow…"; "$PY" -m pip install --quiet --disable-pip-version-check pillow; }
  "$PY" -c "import PIL; print('  Pillow', PIL.__version__)"
  ok "Python du studio prêt ($OUTILS/python)"
  ;;

reglages)
  "$PY" -I "$ICI/reglages.py"
  ;;

*)
  echo "Étapes : verifier, python, reglages"
  exit 1
  ;;
esac
