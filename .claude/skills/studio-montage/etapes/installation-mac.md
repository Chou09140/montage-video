# Installation sur Mac

Commande de base, depuis son dossier (celui ouvert dans Claude) : `zsh .studio/moteur/outils/installer-mac.sh <étape>`.
Chaque étape peut être relancée sans risque (ce qui est déjà installé est sauté).

## 1. Homebrew (seulement s'il manque) : la seule étape où elle doit agir
Homebrew demande le mot de passe de son Mac : tu ne peux pas le taper à sa place.
- Si tu as un outil pour lancer une commande dans le Terminal de l'app (panneau Terminal, outil du type
  « run_in_terminal ») : lance-y la commande ci-dessous et dis-lui de cliquer dans ce panneau pour taper son mot de passe.
- Sinon, guide-la pas à pas :
  1. « Appuie sur Cmd + Espace, tape Terminal, puis Entrée. Une fenêtre blanche ou noire s'ouvre : c'est normal. »
  2. « Copie cette ligne (je te la donne juste en dessous), colle-la dans le Terminal avec Cmd + V, puis appuie sur Entrée. »
     ```
     /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
     ```
  3. « Il te demande ton mot de passe : c'est celui que tu tapes pour allumer ton Mac. Quand tu le tapes, RIEN ne
     s'affiche, même pas des points : c'est normal, tape-le quand même puis appuie sur Entrée. »
  4. « Il te demande d'appuyer sur Entrée pour continuer : appuie. »
  5. « Une fenêtre peut te proposer d'installer les "outils de ligne de commande" : clique sur Installer. »
  6. « Attends le message "Installation successful!" (5 à 15 minutes), puis dis-moi "c'est bon". »
- Vérifie ensuite avec `verifier` (Homebrew doit être coché). Inutile de suivre les « Next steps » affichés par
  Homebrew : les outils du studio le trouvent seuls.

## 2. Le reste, dans l'ordre
`outils` → `python` (arrière-plan) → `modele` (arrière-plan) → `alignement` (arrière-plan) → `moteur` → `navigateur`.
- `outils` installe node, ffmpeg-full (ffmpeg complet, avec sous-titres et bruitages), whisper-cpp et python@3.12.
  Si Homebrew redemande le mot de passe (rare), même méthode qu'au 1.
- Mac Intel (vieux Mac) : tout marche, mais les rendus sont plus lents ; préviens-la gentiment.
- macOS peut afficher « node voudrait accepter des connexions entrantes » au premier lancement de l'éditeur :
  « Clique sur Autoriser, c'est ton éditeur qui démarre. »
