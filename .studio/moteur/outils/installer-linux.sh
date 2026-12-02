#!/bin/bash
# Installation du studio de montage sur une machine Linux (session Claude Code dans le cloud), étape par étape.
# Même principe que installer-mac.sh : chaque étape peut être relancée sans risque.
#
# Usage : bash .studio/moteur/outils/installer-linux.sh <étape>   (depuis le dossier du studio)
#   verifier   ce qui est déjà là, ce qui manque (ne change rien)
#   outils     whisper.cpp compilé depuis ses sources (ffmpeg, Node.js et Python 3.12 sont déjà sur la machine)
#   python     environnement Python du studio : numpy, scipy, torch, torchaudio (version CPU)
#   modele     modèle de transcription Whisper large-v3-turbo (environ 550 Mo)
#   alignement modèle d'alignement des mots MMS (environ 1,2 Go)
#   moteur     moteur d'animation et éditeur (copiés dans ~/studio-outils/moteur, modules Node installés)
#   navigateur navigateur sans écran utilisé par le moteur pour fabriquer les images
#   tout       toutes les étapes, dans l'ordre
set -e
STUDIO="$(cd "$(dirname "$0")/../../.." && pwd)"   # le dossier du studio (celui qui contient .studio/moteur/)
OUTILS="${STUDIO_OUTILS:-$HOME/studio-outils}"
PY="$OUTILS/python/bin/python"
MODELE="$OUTILS/modeles/ggml-large-v3-turbo-q5_0.bin"
MODELE_URL="https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin"
WHISPER_VERSION="v1.7.6"
mkdir -p "$OUTILS"

ok()     { printf '  ✓ %s\n' "$1"; }
manque() { printf '  ✗ %s\n' "$1"; }

etape() {
case "$1" in

verifier)
  echo "Linux : $(uname -m), $(nproc) cœurs, $(free -g | awk '/Mem/{print $2}') Go de mémoire"
  echo "Espace libre : $(df -h "$HOME" | awk 'NR==2{print $4}') (il faut environ 6 Go)"
  command -v node >/dev/null && ok "Node.js $(node -v)" || manque "Node.js"
  if command -v ffmpeg >/dev/null && ffmpeg -hide_banner -filters 2>/dev/null | grep -q " subtitles " && ffmpeg -hide_banner -filters 2>/dev/null | grep -q " rubberband "; then
    ok "ffmpeg complet (avec sous-titres et bruitages)"
  else
    manque "ffmpeg complet"
  fi
  command -v whisper-cli >/dev/null && ok "whisper.cpp (transcription gratuite)" || manque "whisper.cpp"
  [[ -x $PY ]] && "$PY" -c "import numpy, scipy, torch, torchaudio" 2>/dev/null && ok "Python du studio (numpy, scipy, torch)" || manque "Python du studio"
  [[ -f $MODELE ]] && ok "modèle Whisper large-v3-turbo" || manque "modèle Whisper"
  [[ -f ~/.cache/torch/hub/checkpoints/model.pt ]] && ok "modèle d'alignement MMS" || manque "modèle d'alignement MMS"
  [[ -d $OUTILS/moteur/remotion/node_modules ]] && ok "moteur d'animation et éditeur" || manque "moteur d'animation et éditeur"
  compgen -G "$OUTILS/moteur/remotion/node_modules/.remotion/chrome-headless-shell/*" >/dev/null && ok "navigateur du moteur" || manque "navigateur du moteur"
  ;;

outils)
  for o in node ffmpeg ffprobe python3.12 cmake g++ git; do command -v $o >/dev/null || { echo "Il manque $o sur la machine."; exit 2; }; done
  if command -v whisper-cli >/dev/null; then ok "whisper.cpp déjà installé"; exit 0; fi
  echo "→ compilation de whisper.cpp $WHISPER_VERSION (2 à 4 min)…"
  rm -rf "$OUTILS/whisper.cpp"
  git clone --quiet --depth 1 --branch "$WHISPER_VERSION" https://github.com/ggml-org/whisper.cpp "$OUTILS/whisper.cpp"
  cmake -S "$OUTILS/whisper.cpp" -B "$OUTILS/whisper.cpp/build" -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
        -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF >/dev/null
  cmake --build "$OUTILS/whisper.cpp/build" -j"$(nproc)" --target whisper-cli >/dev/null
  ln -sf "$OUTILS/whisper.cpp/build/bin/whisper-cli" /usr/local/bin/whisper-cli
  ok "whisper.cpp"
  ;;

python)
  [[ -x $PY ]] || python3.12 -m venv "$OUTILS/python"
  "$PY" -m pip install --quiet --upgrade pip
  "$PY" -m pip install --quiet --index-url https://download.pytorch.org/whl/cpu "torch==2.5.1" "torchaudio==2.5.1"
  "$PY" -m pip install --quiet "numpy<2" scipy soundfile pillow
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
  tar -C "$STUDIO/.studio/moteur" --exclude node_modules --exclude ./remotion/public/fonts --exclude ./remotion/public/sons \
      --exclude ./remotion/public/montages --exclude ./remotion/public/musique -cf - . | tar -C "$OUTILS/moteur" -xf -
  mkdir -p "$OUTILS/moteur/remotion/public/"{fonts,sons,montages}
  cd "$OUTILS/moteur/remotion"
  if ! cmp -s package-lock.json node_modules/.studio-lock; then
    npm ci --no-audit --no-fund --loglevel=error
    cp package-lock.json node_modules/.studio-lock
  fi
  printf '{"projet": "%s"}\n' "${STUDIO//\"/\\\"}" > "$OUTILS/studio.json"
  ok "moteur installé dans $OUTILS/moteur"
  ;;

navigateur)
  cd "$OUTILS/moteur/remotion"
  # Le site de téléchargement de Remotion est bloqué dans le cloud : on branche le navigateur sans écran
  # déjà installé sur la machine (Playwright, /opt/pw-browsers) à l'endroit où Remotion le cherche.
  PW=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-*linux* 2>/dev/null | head -1)
  if [[ -n $PW ]]; then
    D="node_modules/.remotion/chrome-headless-shell"
    mkdir -p "$D/linux64"
    ln -sfn "$PW" "$D/linux64/chrome-headless-shell-linux64"
    V=$(node -p 'require("./node_modules/@remotion/renderer/dist/browser/get-chrome-download-url.js").TESTED_VERSION')
    printf '%s-remotion-v3' "$V" > "$D/VERSION"
  fi
  npx remotion browser ensure
  ok "navigateur du moteur"
  ;;

tout)
  for e in outils python modele alignement moteur navigateur; do echo "== $e"; ( etape $e ); done
  etape verifier
  ;;

*)
  echo "Étapes : verifier, outils, python, modele, alignement, moteur, navigateur, tout"
  exit 1
  ;;
esac
}

etape "$1"
