# Les commandes du studio

Le moteur qui tourne est celui installé dans `~/studio-outils/moteur/` (copié depuis `moteur/` du studio à
l'installation). Toujours lancer les outils avec le Python du studio, et avec `-I` :

| | Mac | Windows (Git Bash) |
|---|---|---|
| Python du studio (`$PY` ci-dessous) | `~/studio-outils/python/bin/python` | `~/studio-outils/python/Scripts/python.exe` |
| Outils (`$OUTILS` ci-dessous) | `~/studio-outils/moteur/outils` | `~/studio-outils/moteur/outils` |
| Node | `node` (Homebrew) | `node` (ou `"/c/Program Files/nodejs/node.exe"` si une nouvelle fenêtre n'a pas encore été ouverte) |
| ffmpeg (`$FF` ci-dessous) | `ffmpeg` | `~/studio-outils/ffmpeg/bin/ffmpeg.exe` |
| ffprobe (`$FFPROBE` ci-dessous) | `ffprobe` | `~/studio-outils/ffmpeg/bin/ffprobe.exe` |
| Ouvrir un dossier ou une image pour elle | `open <chemin>` | `explorer.exe <chemin>` (chemin Windows) |

Les outils du studio trouvent seuls ffmpeg et whisper (ils ajoutent les bons dossiers au PATH) ; tes propres commandes
ffmpeg, elles, passent par `$FF` et `$FFPROBE` (sous Windows, `ffmpeg` tout court n'existe pas). Les commandes qui durent
plus de 2 minutes (installation, dérush, rendu) se lancent en arrière-plan ; donne-lui des nouvelles.

## Installation
- Mac : `zsh .studio/moteur/outils/installer-mac.sh <étape>` (étapes : verifier, outils, python, modele, alignement, moteur, navigateur)
- Windows : `powershell -ExecutionPolicy Bypass -File .studio/moteur/outils/installer-windows.ps1 <étape>` (mêmes étapes)
- Après une mise à jour du kit (nouveau dossier `.studio/moteur/`) : relancer seulement l'étape `moteur`.

## Polices (Google Fonts)
`$PY -I $OUTILS/polices.py "Nom exact" "Autre police"` → télécharge toutes les graisses dans le moteur.
Le nom doit être exactement celui de fonts.google.com. Une police achetée par la cliente (.ttf / .otf) :
la copier dans `~/studio-outils/moteur/remotion/public/fonts/` et l'ajouter à la main dans `fonts/polices.json`
(`{"famille": "Nom", "fichier": "fonts/fichier.ttf", "style": "normal", "graisse": 700}`).

## Aperçus (DA et style) : dans la page à droite
- Page : `$PY -I $OUTILS/apercus.py page <type> .studio/apercus/<nom>.json --nom <nom>` puis ouvrir
  `http://localhost:3210/apercus?page=<nom>` à droite — types : `duos`, `carrousels`, `planche`, `styles`
  (format de chaque demande en tête de `apercus.py`). Détails : [apercus.md](apercus.md).
- Image fixe à garder : `$PY -I $OUTILS/apercus.py png <type> <demande.json> --sortie "Direction artistique/<image>.png"`.
- Vidéo des aperçus de style : `$PY -I $OUTILS/apercus.py video "Ma marque/<ses 5 s>"` (sans fichier : fond neutre).
- Projet de découverte pour l'éditeur : `$PY -I $OUTILS/apercus.py decouverte`.
- Couleurs d'une image (charte, logo) : `$PY -I $OUTILS/couleurs.py "<image>"`.

## Bruitages
`$PY -I $OUTILS/bruitages.py "Montage/3. Bruitages/<swoosh>" "Montage/3. Bruitages/<clic>" [--pop <son>] [--scintillement <son>] [--clavier <son>]`
→ les 11 sons dans le moteur (7 automatiques + 4 pour la bibliothèque de l'éditeur), et la partie `sons` de son
style.json mise à jour toute seule.

## Une vidéo
1. Transcription seule (pour la lire avant de monter) :
   `$PY -I $OUTILS/derush.py "Montage/1. Vidéos brutes/<vidéo>" --travail "Montage/En cours/<nom>" --sans-montage` → `transcription.txt`
2. Dérush (coupes) : `$PY -I $OUTILS/derush.py "Montage/1. Vidéos brutes/<vidéo>" --script "Montage/En cours/<nom>/script.txt" --travail "Montage/En cours/<nom>" [--pause 0.35]`
   → `derush.mov` (son réglé à −16 LUFS), `coupes.json`, `rapport_derush.md`. `--pause` vient de son style
   (`coupes.pauseMax`). Transcription : Whisper gratuit sur l'ordinateur (ElevenLabs Scribe seulement si elle a
   elle-même demandé ce service et qu'une clé est dans `~/studio-outils/elevenlabs_key.txt`).
3. Images de contrôle : `$PY -I $OUTILS/composer.py "Montage/En cours/<nom>/effets.json" --images` → `images/planche.jpg`
   (OBLIGATOIRE avant l'éditeur et avant tout rendu : la regarder).
4. Rendu : `$PY -I $OUTILS/composer.py "Montage/En cours/<nom>/effets.json" --rendu "Montage/Vidéos finies/<AAAA-MM-JJ>-<nom>.mp4"`
   (l'éditeur le fait aussi avec son bouton Exporter).
5. Vérifier un export : `$FFPROBE -v error -show_entries stream=codec_type,width,height,r_frame_rate,duration -of compact "<fichier>"`
   → 1080 × 1920, 30 i/s, durée du son = durée de l'image (écart ≤ 0,04 s).
6. Caler un texte sur la voix (vérifier, retrouver où commence une phrase) :
   `$PY -I $OUTILS/aligner.py "<vidéo>" "<texte.txt>" [--sortie mots.json]`

## Regarder une vidéo (inspirations, rush)
- Planches d'images (2 images par seconde, 24 par planche) :
  `$FF -loglevel error -i "<vidéo>" -vf "fps=2,scale=270:-1,tile=6x4" "<dossier>/planche-%02d.jpg"`
- Changements de plan (pour compter le rythme des coupes) :
  `$FF -i "<vidéo>" -vf "select='gt(scene,0.2)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*"`
- Durée : `$FFPROBE -v error -show_entries format=duration -of csv=p=0 "<vidéo>"`

## Si quelque chose bloque
- « Je ne trouve pas le dossier du studio » : lancer les commandes depuis son dossier (celui qui contient
  `.claude/skills/studio-montage`), ou ajouter `STUDIO_PROJET="<son dossier>"` devant la commande.
- Remotion plante au démarrage (« Target closed », navigateur introuvable) : relancer l'étape d'installation `navigateur`.
- Whisper introuvable : relancer l'étape `outils` (Mac : `brew install whisper-cpp`).
- Un mot mal reconnu dans les sous-titres : corriger le `texte` de l'effets.json (ou dans l'éditeur, outil Corriger)
  et ajouter le mot dans `motsABienEcrire` de son style.
