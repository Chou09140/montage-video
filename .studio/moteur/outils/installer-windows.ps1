# Installation du studio de montage sur PC Windows 10 ou 11, étape par étape (chaque étape peut être relancée
# sans risque : ce qui est déjà installé est sauté).
#
# Usage (depuis le dossier du studio) :
#   powershell -ExecutionPolicy Bypass -File .studio\moteur\outils\installer-windows.ps1 <étape>
#   verifier   ce qui est déjà là, ce qui manque (ne change rien)
#   outils     Node.js et Python 3.12 (winget, l'installateur de Windows), ffmpeg complet et whisper.cpp
#   python     environnement Python du studio : numpy, scipy, torch, torchaudio (alignement des mots)
#   modele     modèle de transcription Whisper large-v3-turbo (environ 550 Mo)
#   alignement modèle d'alignement des mots MMS (environ 1,2 Go, téléchargé une seule fois)
#   moteur     moteur d'animation et éditeur (copiés dans ~\studio-outils\moteur, modules Node installés)
#   navigateur navigateur sans écran utilisé par le moteur pour fabriquer les images
#
# Tout va dans %USERPROFILE%\studio-outils (hors OneDrive, qui n'aime pas les gros dossiers).
# Testé de bout en bout sur Windows (PowerShell 5.1, lancé depuis Git Bash comme le fait Claude), le 03/11/2026.
# Fichier en UTF-8 AVEC BOM : sans lui, Windows PowerShell 5.1 lit les accents de travers.
param([string]$Etape = "")
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"   # les barres de progression ralentissent beaucoup les téléchargements
# accents lisibles dans la fenêtre de Claude (le fichier est en UTF-8 avec BOM pour Windows PowerShell 5.1)
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch {}
$Studio = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$Outils = if ($env:STUDIO_OUTILS) { $env:STUDIO_OUTILS } else { Join-Path $env:USERPROFILE "studio-outils" }
$Py = Join-Path $Outils "python\Scripts\python.exe"
$Modele = Join-Path $Outils "modeles\ggml-large-v3-turbo-q5_0.bin"
$ModeleUrl = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin"
# ffmpeg « gpl » de BtbN : la version complète (sous-titres libass, rubberband pour les bruitages)
$FfmpegUrl = "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip"
# whisper.cpp : les programmes Windows sont dans les versions « bNNNN » (la « latest » n'en a pas toujours) ;
# si celle-ci disparaît, l'étape cherche la plus récente qui les a.
$WhisperUrl = "https://github.com/ggml-org/whisper.cpp/releases/download/b5454/whisper-bin-x64.zip"
New-Item -ItemType Directory -Force -Path $Outils | Out-Null

# les outils fraîchement installés sont trouvés même sans rouvrir de fenêtre
$env:Path = @((Join-Path $Outils "ffmpeg\bin"), (Join-Path $Outils "whisper"), (Join-Path $env:ProgramFiles "nodejs"),
  [Environment]::GetEnvironmentVariable("Path", "Machine"), [Environment]::GetEnvironmentVariable("Path", "User")) -join ";"

function Ok($t) { Write-Host "  [OK] $t" -ForegroundColor Green }
function Manque($t) { Write-Host "  [MANQUE] $t" -ForegroundColor Red }
function Present($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Python312 {
  $c = @((Join-Path $env:LOCALAPPDATA "Programs\Python\Python312\python.exe"), (Join-Path $env:ProgramFiles "Python312\python.exe"))
  foreach ($p in $c) { if (Test-Path $p) { return $p } }
  return $null
}
function Telecharger($url, $dest) { & curl.exe -L --fail --retry 3 -sS -o $dest $url; if ($LASTEXITCODE -ne 0) { throw "Téléchargement impossible : $url" } }
# Lance un programme (winget, pip, npm…) : ce qu'il écrit sur stderr n'est pas une erreur (Windows PowerShell en fait
# une et arrêtait tout), seul son code de sortie compte ; s'il échoue, l'étape s'arrête avec un message clair.
function Lancer {
  $exe, $reste = $args
  $ErrorActionPreference = "Continue"
  & $exe @reste 2>&1 | ForEach-Object { "$_" }
  if ($LASTEXITCODE -ne 0) { throw "Échec (code $LASTEXITCODE) : $exe $reste" }
}
function Reussit {  # vrai si le programme réussit, sans rien afficher
  $exe, $reste = $args
  $ErrorActionPreference = "Continue"
  & $exe @reste *> $null
  return ($LASTEXITCODE -eq 0)
}
function FfmpegComplet {
  if (-not (Present "ffmpeg")) { return $false }
  $ErrorActionPreference = "Continue"
  $f = (& ffmpeg -hide_banner -filters 2>$null) -join "`n"
  return (($f -match " subtitles ") -and ($f -match " rubberband "))
}

switch ($Etape) {
  "verifier" {
    $os = (Get-CimInstance Win32_OperatingSystem).Caption
    Write-Host "PC : $os, $env:PROCESSOR_ARCHITECTURE"
    $libre = [math]::Round((Get-PSDrive ($env:USERPROFILE.Substring(0, 1))).Free / 1GB, 1)
    Write-Host "Espace libre : $libre Go (il faut environ 6 Go)"
    if (Present "winget") { Ok "winget (l'installateur de Windows)" } else { Manque "winget : installe « App Installer » depuis le Microsoft Store" }
    if (Present "node") { Ok "Node.js $(node -v)" } else { Manque "Node.js" }
    if (Python312) { Ok "Python 3.12" } else { Manque "Python 3.12" }
    if (FfmpegComplet) { Ok "ffmpeg complet" } else { Manque "ffmpeg complet" }
    if (Present "whisper-cli") { Ok "whisper.cpp (transcription gratuite)" } else { Manque "whisper.cpp" }
    if ((Test-Path $Py) -and (Reussit $Py -c "import numpy, scipy, torch, torchaudio")) { Ok "Python du studio (numpy, scipy, torch)" } else { Manque "Python du studio" }
    if (Test-Path $Modele) { Ok "modèle Whisper large-v3-turbo" } else { Manque "modèle Whisper" }
    if (Test-Path (Join-Path $env:USERPROFILE ".cache\torch\hub\checkpoints\model.pt")) { Ok "modèle d'alignement MMS" } else { Manque "modèle d'alignement MMS" }
    if (Test-Path (Join-Path $Outils "moteur\remotion\node_modules")) { Ok "moteur d'animation et éditeur" } else { Manque "moteur d'animation et éditeur" }
  }
  "outils" {
    if (-not (Present "winget")) { Write-Host "winget manque : installe « App Installer » depuis le Microsoft Store, puis recommence."; exit 2 }
    # Windows peut demander « Voulez-vous autoriser cette application à apporter des modifications ? » : répondre Oui
    if (-not (Present "node")) { Lancer winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements; Ok "Node.js" } else { Ok "Node.js déjà installé" }
    if (-not (Python312)) { Lancer winget install -e --id Python.Python.3.12 --scope user --architecture x64 --accept-package-agreements --accept-source-agreements; Ok "Python 3.12" } else { Ok "Python 3.12 déjà installé" }
    if (-not (Test-Path (Join-Path $Outils "ffmpeg\bin\ffmpeg.exe"))) {
      Write-Host "-> téléchargement de ffmpeg complet (environ 150 Mo)..."
      $zip = Join-Path $Outils "ffmpeg.zip"; Telecharger $FfmpegUrl $zip
      $tmp = Join-Path $Outils "ffmpeg-tmp"; Expand-Archive -Force $zip $tmp
      $dossier = Get-ChildItem $tmp -Directory | Select-Object -First 1
      Move-Item -Force $dossier.FullName (Join-Path $Outils "ffmpeg"); Remove-Item -Recurse -Force $tmp, $zip
    }
    Ok "ffmpeg complet"
    if (-not (Test-Path (Join-Path $Outils "whisper\whisper-cli.exe"))) {
      Write-Host "-> téléchargement de whisper.cpp..."
      $zip = Join-Path $Outils "whisper.zip"
      try { Telecharger $WhisperUrl $zip } catch {
        $versions = (& curl.exe -sSL "https://api.github.com/repos/ggml-org/whisper.cpp/releases?per_page=30") -join "`n" | ConvertFrom-Json
        $url = $versions | ForEach-Object { $_.assets } | Where-Object { $_.name -eq "whisper-bin-x64.zip" } |
          Select-Object -First 1 -ExpandProperty browser_download_url
        if (-not $url) { throw "whisper.cpp introuvable sur GitHub" }
        Telecharger $url $zip
      }
      $tmp = Join-Path $Outils "whisper-tmp"; Expand-Archive -Force $zip $tmp
      $exe = Get-ChildItem $tmp -Recurse -Filter "whisper-cli.exe" | Select-Object -First 1
      New-Item -ItemType Directory -Force -Path (Join-Path $Outils "whisper") | Out-Null
      Copy-Item -Force (Join-Path $exe.DirectoryName "*") (Join-Path $Outils "whisper")
      Remove-Item -Recurse -Force $tmp, $zip
    }
    Ok "whisper.cpp"
  }
  "python" {
    $p312 = Python312
    if (-not $p312) { Write-Host "Python 3.12 manque : lance d'abord l'étape « outils »."; exit 2 }
    if (-not (Test-Path $Py)) { Lancer $p312 -m venv (Join-Path $Outils "python") }
    Lancer $Py -m pip install --quiet --upgrade pip
    Lancer $Py -m pip install --quiet "torch==2.5.1" "torchaudio==2.5.1" "numpy<2" scipy soundfile pillow
    Lancer $Py -c "import numpy, scipy, torch, torchaudio; print('torch', torch.__version__)"
    Ok "Python du studio prêt ($Outils\python)"
  }
  "modele" {
    New-Item -ItemType Directory -Force -Path (Join-Path $Outils "modeles") | Out-Null
    if (Test-Path $Modele) { Ok "modèle Whisper déjà là"; break }
    Write-Host "-> téléchargement du modèle Whisper (environ 550 Mo)..."
    Telecharger $ModeleUrl "$Modele.part"; Move-Item -Force "$Modele.part" $Modele
    Ok "modèle Whisper"
  }
  "alignement" {
    Lancer $Py -I -c "import torchaudio; torchaudio.pipelines.MMS_FA.get_model(with_star=False); print('ok')"
    Ok "modèle d'alignement MMS"
  }
  "moteur" {
    $dest = Join-Path $Outils "moteur"
    # copie du moteur (les polices, bruitages et vidéos déjà préparés dans public\ sont gardés)
    robocopy (Join-Path $Studio ".studio\moteur") $dest /E /NFL /NDL /NJH /NJS /XD node_modules fonts sons montages musique | Out-Null
    foreach ($d in "fonts", "sons", "montages") { New-Item -ItemType Directory -Force -Path (Join-Path $dest "remotion\public\$d") | Out-Null }
    # modules Node : réinstallés seulement si la liste a changé (une mise à jour du kit, par exemple)
    Push-Location (Join-Path $dest "remotion")
    $verrou = "node_modules\.studio-lock"
    if (-not (Test-Path $verrou) -or ((Get-FileHash package-lock.json).Hash -ne (Get-FileHash $verrou).Hash)) {
      Lancer npm.cmd ci --no-audit --no-fund --loglevel=error
      Copy-Item package-lock.json $verrou
    }
    Pop-Location
    @{ projet = $Studio } | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $Outils "studio.json")
    Ok "moteur installé dans $dest"
  }
  "navigateur" {
    Push-Location (Join-Path $Outils "moteur\remotion"); Lancer npx.cmd remotion browser ensure; Pop-Location
    Ok "navigateur du moteur"
  }
  default { Write-Host "Étapes : verifier, outils, python, modele, alignement, moteur, navigateur"; exit 1 }
}
