# Étape 2 — Installer le kit (court, et expliqué)

Le kit est léger : pas de vidéo, donc pas de gros téléchargements ni de mot de passe. Il faut seulement **Python**
(« le petit moteur qui fait tourner les outils du kit ») et **Pillow** (« le dessinateur qui fabrique tes images, en
vraie qualité Instagram »). En tout 1 à 3 minutes, environ 100 Mo, rangés dans le dossier `studio-outils` de son
ordinateur (pas sur le Bureau, souvent synchronisé avec iCloud ou OneDrive). Si le studio de montage est déjà
installé, son Python sert aussi ici : il n'y a presque rien à faire.

Explique en une ou deux phrases ce qui s'installe, puis « On y va ? » (à cocher : « Oui, vas-y (Recommandé) » /
« Attends, j'ai une question »). Après, « ✓ C'est installé ».

## 0. Déballer le kit (toute première fois, avant l'accueil)
Elle a créé son dossier (ex. « Création de contenu ») sur son Bureau, y a glissé `Kit Carrousel.zip` et l'a ouvert dans
Claude. Tout doit se retrouver DIRECTEMENT dans son dossier (pas dans un sous-dossier « Kit Carrousel ») :
- le zip est là : Mac `ditto -x -k "Kit Carrousel.zip" .` ; Windows `tar -xf "Kit Carrousel.zip"`.
  Le kit ne contient aucun fichier du même nom que ceux du studio de montage : rien n'est écrasé.
- elle l'a déjà décompressé (un dossier `Kit Carrousel/` contenant `.studio/`) : remonte tout son contenu, fichiers
  cachés compris, dans son dossier (sans écraser un fichier qui existe déjà), puis supprime le dossier
  `Kit Carrousel/` devenu vide ;
- le zip n'est pas dans son dossier : regarde dans ses Téléchargements, sinon demande-lui de l'y glisser.
Laisse le zip où il est (il sert de secours pour réinstaller). Ne touche à rien d'autre dans son dossier. Puis fais
l'accueil ([1-accueil.md](1-accueil.md)). Si Claude demande l'autorisation de lancer une commande pendant
l'installation, dis-lui : « Clique sur Autoriser, c'est moi qui installe ton kit. »

## 1. Vérifier
Mac : `zsh .studio/carrousel/outils/installer-mac.sh verifier` —
Windows : `powershell -ExecutionPolicy Bypass -File .studio/carrousel/outils/installer-windows.ps1 verifier`
Traduis le résultat en une phrase (« Ton Mac a tout ce qu'il faut, il manque juste le dessinateur d'images. »).

## 2. Installer (en arrière-plan)
Même commande avec l'étape `python` (outil Bash, en arrière-plan). **Pendant ce temps, pose les questions de
l'étape 3** ([3-projet.md](3-projet.md)) : « Pendant que ça s'installe, parle-moi de ton projet. »
Quand c'est fini, lance l'étape `reglages` : elle ajoute les autorisations du kit et la fiche du dossier (`CLAUDE.md`)
SANS rien écraser (si le studio de montage est là, sa fiche reste intacte : on y ajoute juste une partie).
- Mac : si l'installation de Python échoue (pas d'internet, Mac très ancien), relance une fois ; sinon dis-le-lui
  simplement et propose de réessayer plus tard.
- Windows : si Windows demande « Voulez-vous autoriser… ? », « Clique sur Oui, c'est l'installation de ton kit. »

## 3. La fenêtre de droite
Lance la fenêtre ([../reference/fenetre.md](../reference/fenetre.md), « Lancer ») : c'est là qu'elle verra ses
polices, ses couleurs et ses carrousels. Pas besoin de l'ouvrir tout de suite.

## Fin de l'étape
Relance `verifier` : tout doit être coché. « ✓ Ton kit est installé ! » Progression : `installation`.
Si l'étape 3 n'est pas finie, termine-la ; sinon → [4-da.md](4-da.md).
