#!/bin/zsh
# Installation du studio de montage sur Mac, étape par étape (chaque étape peut être relancée sans risque :
# ce qui est déjà installé est sauté).
#
# Usage : zsh .studio/moteur/outils/installer-mac.sh <étape>   (depuis le dossier de la cliente)
#   verifier   ce qui est déjà là, ce qui manque (ne change rien)
#   outils     Node.js, ffmpeg complet (sous-titres, bruitages), whisper.cpp, Python 3.12   (via Homebrew)
#   python     environnement Python du studio : numpy, scipy, torch, torchaudio (alignement des mots)
#   modele     modèle de transcription Whisper large-v3-turbo (environ 550 Mo)
#   alignement modèle d'alignement des mots MMS (environ 1,2 Go, téléchargé une seule fois)
#   moteur     moteur d'animation et éditeur (copiés dans ~/studio-outils/moteur, modules Node installés)
#   navigateur navigateur sans écran utilisé par le moteur pour fabriquer les images
#
# Les outils lourds vont dans ~/studio-outils (hors du Bureau, souvent synchronisé avec iCloud).
set -e
setopt null_glob
export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/usr/local/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
STUDIO="${0:A:h:h:h:h}"          # le dossier de la cliente (celui qui contient .studio/moteur/)
OUTILS="${STUDIO_OUTILS:-$HOME/studio-outils}"
PY="$OUTILS/python/bin/python"
MODELE="$OUTILS/modeles/ggml-large-v3-turbo-q5_0.bin"
MODELE_URL="https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin"
mkdir -p "$OUTILS"

ok()     { print -r -- "  ✓ $1"; }
manque() { print -r -- "  ✗ $1"; }

# brew est trouvé même si le Terminal n'a pas encore été rouvert après son installation
BREW=""
for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [[ -x $b ]] && BREW=$b && break; done

case "$1" in

verifier)
  echo "Mac : $(sw_vers -productVersion), processeur $(uname -m) ($( [[ $(uname -m) == arm64 ]] && echo 'Apple Silicon' || echo 'Intel'))"
  echo "Espace libre : $(df -h "$HOME" | awk 'NR==2{print $4}') (il faut environ 6 Go)"
  [[ -n $BREW ]] && ok "Homebrew" || manque "Homebrew (le magasin d'outils du Mac)"
  command -v node >/dev/null && ok "Node.js $(node -v)" || manque "Node.js"
  if command -v ffmpeg >/dev/null && ffmpeg -hide_banner -filters 2>/dev/null | grep -q " subtitles " && ffmpeg -hide_banner -filters 2>/dev/null | grep -q " rubberband "; then
    ok "ffmpeg complet (avec sous-titres et bruitages)"
  else
    manque "ffmpeg complet"
  fi
  command -v whisper-cli >/dev/null && ok "whisper.cpp (transcription gratuite)" || manque "whisper.cpp"
  [[ -x $PY ]] && "$PY" -c "import numpy, scipy, torch, torchaudio" 2>/dev/null && ok "Python du studio (numpy, scipy, torch)" || manque "Python du studio"
  [[ -f $MODELE ]] && ok "modèle Whisper large-v3-turbo" || manque "modèle Whisper"
  [[ -n $(print ~/.cache/torch/hub/checkpoints/model.pt) ]] && ok "modèle d'alignement MMS" || manque "modèle d'alignement MMS"
  [[ -d $OUTILS/moteur/remotion/node_modules ]] && ok "moteur d'animation et éditeur" || manque "moteur d'animation et éditeur"
  [[ -n $(print ~/.remotion/chrome-headless-shell/*(N) "$OUTILS"/moteur/remotion/node_modules/.remotion/chrome-headless-shell/*(N)) ]] && ok "navigateur du moteur" || manque "navigateur du moteur"
  ;;

outils)
  if [[ -z $BREW ]]; then
    echo "Homebrew n'est pas installé : il faut le faire dans le Terminal (il demande le mot de passe du Mac)."
    exit 2
  fi
  eval "$($BREW shellenv)"
  # ffmpeg-full : la version complète de ffmpeg (sous-titres libass, rubberband pour les bruitages)
  for f in node ffmpeg-full whisper-cpp python@3.12; do
    if $BREW list --formula $f >/dev/null 2>&1; then ok "$f déjà installé"; else echo "→ installation de $f…"; $BREW install $f; ok "$f"; fi
  done
  ;;

python)
  P312=""
  for p in /opt/homebrew/opt/python@3.12/bin/python3.12 /usr/local/opt/python@3.12/bin/python3.12; do [[ -x $p ]] && P312=$p && break; done
  [[ -z $P312 ]] && { echo "Python 3.12 manque : lance d'abord l'étape « outils »."; exit 2; }
  [[ -x $PY ]] || "$P312" -m venv "$OUTILS/python"
  "$PY" -m pip install --quiet --upgrade pip
  # torch : la dernière version qui existe encore pour les Mac Intel est la 2.2
  if [[ $(uname -m) == arm64 ]]; then T=2.5.1; else T=2.2.2; fi
  "$PY" -m pip install --quiet "torch==$T" "torchaudio==$T" "numpy<2" scipy soundfile pillow
  "$PY" -c "import numpy, scipy, torch, torchaudio; print('torch', torch.__version__)"
  ok "Python du studio prêt ($OUTILS/python)"
  ;;

modele)
  mkdir -p "$OUTILS/modeles"
  if [[ -f $MODELE ]]; then ok "modèle Whisper déjà là"; exit 0; fi
  echo "→ téléchargement du modèle Whisper (environ 550 Mo)…"
  curl -L --fail --retry 3 -C - -sS -o "$MODELE.part" "$MODELE_URL"
  mv "$MODELE.part" "$MODELE"
  ok "modèle Whisper ($MODELE)"
  ;;

alignement)
  "$PY" -I -c "import torchaudio; torchaudio.pipelines.MMS_FA.get_model(with_star=False); print('ok')"
  ok "modèle d'alignement MMS"
  ;;

moteur)
  mkdir -p "$OUTILS/moteur"
  # copie du moteur (les polices, bruitages et vidéos déjà préparés dans public/ sont gardés)
  rsync -a --exclude node_modules --exclude 'public/fonts' --exclude 'public/sons' --exclude 'public/montages' --exclude 'public/musique' \
    "$STUDIO/.studio/moteur/" "$OUTILS/moteur/"
  mkdir -p "$OUTILS/moteur/remotion/public/"{fonts,sons,montages}
  cd "$OUTILS/moteur/remotion"
  # modules Node : réinstallés seulement si la liste a changé (une mise à jour du kit, par exemple)
  if ! cmp -s package-lock.json node_modules/.studio-lock; then
    npm ci --no-audit --no-fund --loglevel=error
    cp package-lock.json node_modules/.studio-lock
  fi
  # le dossier du studio, pour les outils lancés d'ailleurs (l'éditeur, par exemple)
  print -r -- "{\"projet\": \"${STUDIO//\"/\\\"}\"}" > "$OUTILS/studio.json"
  ok "moteur installé dans $OUTILS/moteur"
  ;;

navigateur)
  cd "$OUTILS/moteur/remotion"
  npx remotion browser ensure
  ok "navigateur du moteur"
  ;;

*)
  echo "Étapes : verifier, outils, python, modele, alignement, moteur, navigateur"
  exit 1
  ;;
esac
