# Installation sur PC Windows 10 ou 11

Commande de base, depuis son dossier (celui ouvert dans Claude) :
`powershell -ExecutionPolicy Bypass -File .studio/moteur/outils/installer-windows.ps1 <étape>`
(étapes : verifier, outils, python, modele, alignement, moteur, navigateur). Chaque étape peut être relancée sans risque.

Installation et montage validés sur Windows (test automatique de bout en bout, dans Git Bash). Si une étape échoue
quand même : lis l'erreur, répare (télécharge à la main l'outil manquant dans `~/studio-outils/`, en gardant la même
organisation), et note ce qui a été fait dans `.studio/notes-installation.md` (à transmettre au support du kit).

## 0. Git Bash d'abord (sinon les commandes du studio ne marchent pas)
Toutes les commandes du studio sont écrites pour **Git Bash** (l'outil Bash de Claude sous Windows). Sans « Git pour
Windows », Claude n'a que PowerShell : c'est le cas si tu n'as pas d'outil Bash dans cette conversation (ou si
`bash --version` échoue). Alors, avant tout le reste :
1. Préviens-la : « Je dois d'abord installer Git, un petit outil gratuit qui me permet de piloter ton studio.
   Windows va peut-être te demander d'autoriser : clique sur Oui. »
2. `winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements`
3. Écris `.studio/progression.json` avec `"ordinateur": "windows"` (étapes déjà faites gardées), puis :
   « C'est installé. Ferme complètement l'application Claude (clic droit sur son icône en bas de l'écran, puis
   Quitter), rouvre-la, ouvre ton dossier et écris : on continue. »
Dans la nouvelle conversation, l'outil Bash est là : reprends à « 1. Vérifier ce qui est déjà là ».

## 1. outils (elle devra cliquer sur « Oui »)
- winget (l'installateur de Windows) installe Node.js et Python 3.12. Préviens-la AVANT :
  « Windows va peut-être ouvrir une fenêtre "Voulez-vous autoriser cette application à apporter des modifications ?"
  Clique sur Oui : c'est l'installation de tes outils. »
- winget manque (vieux Windows 10) : « Ouvre le Microsoft Store, cherche "App Installer", clique sur Installer,
  puis dis-moi "c'est bon". »
- ffmpeg complet et whisper.cpp sont téléchargés directement dans `studio-outils` (rien à faire pour elle).

## 2. Le reste, dans l'ordre
`python` (arrière-plan) → `modele` (arrière-plan) → `alignement` (arrière-plan) → `moteur` → `navigateur`.
- Si Node.js ou Python ne sont pas trouvés juste après leur installation : c'est normal, Windows ne les voit
  qu'après une nouvelle fenêtre ; le script les cherche à leur place habituelle. En dernier recours : lui demander
  de fermer et rouvrir l'application Claude, puis reprendre (la progression est enregistrée).
- Le pare-feu Windows peut demander d'autoriser « Node.js » au premier lancement de l'éditeur : « Clique sur Autoriser. »
- OneDrive synchronise souvent le Bureau et les Documents : c'est pour ça que les outils vont dans `studio-outils`.
