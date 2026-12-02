# La page d'aperçus (dans le panneau de droite)

Tout ce qu'elle doit choisir en le VOYANT s'affiche dans une page ouverte à droite, dans l'app Claude : duos de
polices, carrousels d'essai, planche de DA, styles de montage A / B / C, galerie des animations. Les styles et les
animations y tournent en boucle (le vrai moteur, comme dans son éditeur). Elle ne quitte jamais Claude.

## Comment faire
1. Le serveur du studio tourne ([editeur.md](editeur.md), « Lancer »). Il sert l'éditeur ET cette page.
2. Écris la demande dans `.studio/apercus/<nom>.json` (format en tête de `.studio/moteur/outils/apercus.py` ; modèles
   dans [../modeles/apercus/](../modeles/apercus/)), puis :
   `$PY -I $OUTILS/apercus.py page <type> .studio/apercus/<nom>.json --nom <nom>`
   (types : `duos`, `carrousels`, `planche`, `styles` — la galerie des animations est aussi un `styles`).
3. Ouvre `http://localhost:3210/apercus?page=<nom>` dans le panneau de droite (outil du navigateur intégré :
   preview_start avec cette `url`, ou navigate si le panneau est ouvert). Si tu la modifies ensuite (nouvelle
   commande `page` avec le même nom), elle se met à jour toute seule, sans recharger.
4. Regarde-la toi-même (capture d'écran du panneau) : textes coupés, contrastes, vidéos qui tournent. Puis pose ta
   question à cocher dans la conversation (« A », « B », « C », « Autre »).
5. « Si tu ne vois pas le panneau à droite : Cmd + Maj + B sur Mac (Ctrl + Maj + B sur PC). »

## À savoir
- Champs de page facultatifs dans la demande : `titre`, `sousTitre` (une phrase qui dit quoi regarder), `question`.
- Chaque choix est une carte : `lettre` (A, B, C ou 1, 2, 3…), `nom`, `lignes` (2 ou 3 lignes concrètes : ce que
  fait ce choix, en mots simples), et ses visuels.
- Les aperçus de style tournent sur 5 secondes de SA vidéo si elle en a envoyé une (`apercus.py video <fichier>`),
  sinon sur un fond neutre dans ses couleurs (`apercus.py video` sans fichier).
- Une image fixe à garder (sa planche, par exemple) : `apercus.py png <type> <demande> --sortie "Direction artistique/<image>.png"`.
- Pas d'outil de navigateur dans l'app ? Ouvre l'adresse dans son navigateur (`open <adresse>` sur Mac,
  `start <adresse>` sur Windows) et dis-lui de revenir dans Claude pour répondre.
