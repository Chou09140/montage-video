# Étape 2 — Installer les outils (en expliquant chaque étape)

Elle a choisi de comprendre ce qui s'installe : AVANT chaque étape, explique en une ou deux phrases à quoi sert
l'outil, puis demande « On y va ? » (question à cocher : « Oui, vas-y (Recommandé) » / « Attends, j'ai une
question »). Pendant l'étape, une ligne d'avancement. Après, « ✓ C'est installé ».

Tout ce qui est lourd va dans le dossier `studio-outils` de son ordinateur, pas sur le Bureau (souvent synchronisé
avec iCloud ou OneDrive, qui n'aiment pas les gros fichiers). Dis-le-lui une fois, simplement.

## 0. Déballer le kit (toute première fois, avant l'accueil)
Elle a créé son dossier (ex. « Création de contenu ») sur son Bureau, y a glissé `Studio Flow.zip` et l'a ouvert dans
Claude. Tout doit se retrouver DIRECTEMENT dans son dossier (pas dans un sous-dossier « Studio Flow ») :
- le zip est là : Mac `ditto -x -k "Studio Flow.zip" .` ; Windows dans Git Bash
  `/c/Windows/System32/tar.exe -xf "Studio Flow.zip"` (le `tar` tout court de Git Bash ne sait pas ouvrir un zip),
  dans PowerShell `tar.exe -xf "Studio Flow.zip"` ;
- elle l'a déjà décompressé (un dossier `Studio Flow/` contenant `.studio/`) : remonte tout son contenu, fichiers
  cachés compris, dans son dossier, puis supprime le dossier `Studio Flow/` devenu vide ;
- le zip n'est pas dans son dossier : regarde dans ses Téléchargements, sinon demande-lui de l'y glisser.
Laisse le zip où il est (il sert de secours pour réinstaller) : ne pose pas de question à son sujet. Ne touche à rien d'autre qui serait déjà dans son dossier. Lis le `CLAUDE.md` déballé, puis fais l'accueil
([1-accueil.md](1-accueil.md)). Si Claude demande l'autorisation de lancer une commande pendant l'installation,
dis-lui : « Clique sur Autoriser, c'est moi qui installe tes outils. »

## 1. Vérifier ce qui est déjà là
Mac : `zsh .studio/moteur/outils/installer-mac.sh verifier` — Windows : `powershell -ExecutionPolicy Bypass -File .studio/moteur/outils/installer-windows.ps1 verifier`
Traduis le résultat en une phrase (« Ton Mac a déjà Node.js, il nous manque 6 outils. Il faut environ 6 Go
d'espace libre, tu en as 120 : parfait. »). S'il manque de la place, dis-le avant d'aller plus loin.
Ensuite, suis le chapitre de son ordinateur : [installation-mac.md](installation-mac.md) ou
[installation-windows.md](installation-windows.md).

## Les étapes, et comment les expliquer
| Étape | Ce que tu lui dis | Durée |
|---|---|---|
| Le magasin d'outils (Mac : Homebrew ; Windows : winget, déjà là) | « C'est l'appli qui installe proprement les outils sur ton ordinateur, un peu comme l'App Store. » | 5 à 15 min |
| outils | « Node.js fait tourner ton éditeur ; ffmpeg découpe et assemble la vidéo ; Whisper écrit tout ce que tu dis, gratuitement et sans rien envoyer sur internet. » | 5 à 10 min |
| python | « Le cerveau qui cale chaque sous-titre au centième de seconde sur ta voix. » | 3 à 5 min |
| modele | « Le dictionnaire de Whisper pour comprendre le français (environ 550 Mo). » | 1 à 5 min |
| alignement | « Le modèle qui retrouve exactement quand tu dis chaque mot (environ 1,2 Go, une seule fois). » | 2 à 10 min |
| moteur | « Ton moteur d'animation et ton éditeur de montage. » | 2 à 5 min |
| navigateur | « Une petite fenêtre invisible dans laquelle le moteur dessine tes animations. » | 1 à 2 min |

Lance les étapes longues (python, modele, alignement, moteur) en arrière-plan. **Pendant qu'elles tournent, pose
les questions de l'étape 3** ([3-projet.md](3-projet.md)) : dis « Pendant que ça télécharge, parle-moi de ton projet ».
Reviens à l'installation dès qu'une étape se termine (annonce-le entre deux séries de questions).

## La transcription
Whisper (gratuit, sur son ordinateur) est installé d'office. N'en dis pas plus (pas de service payant à présenter).
Seulement si ELLE demande une transcription plus précise : ElevenLabs Scribe (payant) ; elle crée un compte sur
elevenlabs.io, copie sa clé API, et TU la ranges dans `~/studio-outils/elevenlabs_key.txt` (jamais dans le studio).

## Fin de l'étape
Relance `verifier` : tout doit être coché. Lance le serveur du studio (il sert la page d'aperçus et l'éditeur :
[../reference/editeur.md](../reference/editeur.md), « Lancer »). Dis-lui « ✓ Ton studio est installé ! » et mets à jour la progression
(`installation`). Si l'étape 3 n'est pas finie, termine-la ; sinon → [4-da.md](4-da.md).
