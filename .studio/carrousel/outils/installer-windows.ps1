# Installation du kit Carrousel sur PC Windows 10 ou 11 (léger : ni vidéo, ni gros téléchargements).
# Chaque étape peut être relancée sans risque : ce qui est déjà installé est sauté.
#
# Usage (depuis le dossier de la cliente) :
#   powershell -ExecutionPolicy Bypass -File .studio\carrousel\outils\installer-windows.ps1 <étape>
#   verifier   ce qui est déjà là, ce qui manque (ne change rien)
#   python     Python du studio + Pillow (le dessinateur d'images), dans %USERPROFILE%\studio-outils\python
#   reglages   autorisations des commandes du kit et fiche CLAUDE.md du dossier (sans rien écraser)
#
# Si le kit Montage est déjà installé, son Python sert aussi ici : on y ajoute seulement Pillow s'il manque.
# À FAIRE TESTER sur un vrai PC avant la vente (écrit et relu, mais pas encore lancé sur Windows).
param([string]$Etape = "")
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Outils = if ($env:STUDIO_OUTILS) { $env:STUDIO_OUTILS } else { Join-Path $env:USERPROFILE "studio-outils" }
$Py = Join-Path $Outils "python\Scripts\python.exe"
New-Item -ItemType Directory -Force -Path $Outils | Out-Null

function Ok($t) { Write-Host "  [OK] $t" -ForegroundColor Green }
function Manque($t) { Write-Host "  [MANQUE] $t" -ForegroundColor Red }
function APillow { if (-not (Test-Path $Py)) { return $false }; & $Py -c "import PIL" 2>$null; return ($LASTEXITCODE -eq 0) }

switch ($Etape) {
  "verifier" {
    $os = (Get-CimInstance Win32_OperatingSystem).Caption
    Write-Host "PC : $os, $env:PROCESSOR_ARCHITECTURE"
    $libre = [math]::Round((Get-PSDrive ($env:USERPROFILE.Substring(0, 1))).Free / 1GB, 1)
    Write-Host "Espace libre : $libre Go (il faut environ 300 Mo)"
    if (APillow) { Ok "Python du studio, avec Pillow" }
    elseif (Test-Path $Py) { Manque "Pillow (le Python du studio est là, il manque juste Pillow)" }
    else { Manque "Python du studio" }
  }
  "python" {
    if (-not (Test-Path $Py)) {
      # uv : un petit installateur qui télécharge Python tout seul, sans droits administrateur
      $Uv = (Get-Command uv -ErrorAction SilentlyContinue).Source
      if (-not $Uv) { $Uv = Join-Path $env:USERPROFILE ".local\bin\uv.exe" }
      if (-not (Test-Path $Uv)) {
        Write-Host "-> installation de l'installateur Python (uv)..."
        $env:UV_NO_MODIFY_PATH = "1"
        Invoke-RestMethod https://astral.sh/uv/install.ps1 | Invoke-Expression | Out-Null
      }
      Write-Host "-> installation de Python 3.12..."
      & $Uv venv --quiet --seed --python 3.12 (Join-Path $Outils "python")
    }
    if (-not (APillow)) { Write-Host "-> installation de Pillow..."; & $Py -m pip install --quiet --disable-pip-version-check pillow }
    & $Py -c "import PIL; print('  Pillow', PIL.__version__)"
    Ok "Python du studio pret ($Outils\python)"
  }
  "reglages" {
    & $Py -I (Join-Path $PSScriptRoot "reglages.py")
  }
  default { Write-Host "Etapes : verifier, python, reglages"; exit 1 }
}
