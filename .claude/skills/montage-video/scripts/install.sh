#!/usr/bin/env bash
# Installation des outils du skill "montage-video" (100 % gratuits).
# Usage : bash ~/.claude/skills/montage-video/scripts/install.sh
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
ok() { printf "  ✅ %s\n" "$1"; }
warn() { printf "  ⚠️  %s\n" "$1"; }

echo "== Installation du skill montage-video =="

if [[ "$(uname)" == "Darwin" ]]; then
  if ! command -v brew >/dev/null 2>&1; then
    for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [[ -x $b ]] && eval "$($b shellenv)"; done
  fi
  if ! command -v brew >/dev/null 2>&1; then
    echo
    echo "❌ Homebrew (l'installateur d'outils gratuit pour Mac) n'est pas installé."
    echo "   Ouvre l'app Terminal, colle cette ligne, appuie sur Entrée et tape ton mot de passe Mac :"
    echo '   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'
    exit 2
  fi
  ok "Homebrew"
  for pkg in ffmpeg node python@3.12; do
    if brew list --versions "$pkg" >/dev/null 2>&1; then ok "$pkg déjà installé"; else echo "  → installation de $pkg…"; brew install "$pkg"; fi
  done
  PY="$(brew --prefix python@3.12)/bin/python3.12"
else
  PY="$(command -v python3)"
fi

command -v ffmpeg >/dev/null && ok "FFmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)"
command -v node >/dev/null && ok "Node $(node --version)"

# Environnement Python dédié (Whisper)
if [[ ! -x "$SKILL/.venv/bin/python" ]]; then
  "$PY" -m venv "$SKILL/.venv"
fi
"$SKILL/.venv/bin/pip" install -q --upgrade pip
"$SKILL/.venv/bin/pip" install -q "faster-whisper==1.2.1" "numpy>=1.26"
ok "Whisper (faster-whisper) installé"

# Remotion (moteur d'animation) + polices
cd "$SKILL/remotion"
npm ci --no-audit --no-fund --loglevel=error || npm install --no-audit --no-fund --loglevel=error
ok "Remotion installé"
npx remotion browser ensure >/dev/null 2>&1 && ok "Navigateur de rendu prêt" || warn "Le navigateur de rendu sera téléchargé au premier rendu"

# Effets sonores
"$SKILL/.venv/bin/python" "$SKILL/scripts/make_sfx.py" "$SKILL/assets/sfx" >/dev/null && ok "Effets sonores prêts"

# Modèle de transcription (téléchargé une fois, ~1,5 Go)
MODEL="${MONTAGE_WHISPER:-medium}"
"$SKILL/.venv/bin/python" - "$MODEL" <<'EOF'
import sys
from faster_whisper import WhisperModel
try:
    WhisperModel(sys.argv[1], device="cpu", compute_type="int8")
except Exception:
    from huggingface_hub import hf_hub_download
    for f in ["config.json", "tokenizer.json", "vocabulary.txt", "model.bin"]:
        hf_hub_download(f"Systran/faster-whisper-{sys.argv[1]}", f)
print("  ✅ Modèle de transcription « %s » prêt" % sys.argv[1])
EOF

echo
echo "🎬 Tout est prêt ! Dis simplement à Claude : « monte la vidéo du dossier … »"
