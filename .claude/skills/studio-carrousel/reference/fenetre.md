# La fenêtre de droite

Tout ce qu'elle choisit en le VOYANT s'affiche dans une page ouverte à droite, dans l'app Claude : duos de polices,
palettes, planche, et les 3 propositions de chaque carrousel ou set de stories, **l'une au-dessous de l'autre**.
Elle peut **zoomer** (pincer le trackpad, Ctrl + molette, ou les boutons − / + en bas), **se déplacer** (glisser avec
la souris, ou deux doigts sur le trackpad), double-cliquer pour agrandir un endroit, et « Tout voir » pour revenir.
Elle ne quitte jamais Claude.

## Lancer
1. Déjà lancée ? `curl -s http://localhost:3220/api/studio` répond avec le chemin de SON dossier (celui ouvert dans
   Claude) → passer au 2. S'il répond avec un AUTRE dossier, c'est la fenêtre d'un autre dossier : prendre le port
   suivant (3221…).
   Sinon, en arrière-plan (outil Bash, run_in_background), depuis son dossier :
   - Mac : `exec ~/studio-outils/python/bin/python -I .studio/carrousel/outils/serveur.py --port 3220`
   - Windows : `~/studio-outils/python/Scripts/python.exe -I .studio/carrousel/outils/serveur.py --port 3220`
   Attendre la ligne « Fenêtre prête ».
   Port 3220 occupé par autre chose : prendre le suivant libre (3221, 3222…) et l'utiliser partout ensuite.
   (Le studio de montage utilise le 3210 : les deux tournent ensemble sans souci.)
2. Ouvrir `http://localhost:3220/?page=<nom>` dans le panneau de droite : outil du navigateur intégré (preview_start
   avec cette `url`, ou navigate si le panneau est déjà ouvert). Si cet outil n'existe pas : l'ouvrir dans son
   navigateur (`open <adresse>` sur Mac, `start <adresse>` sur Windows) et lui dire de revenir dans Claude pour répondre.
3. La première fois : « Ta fenêtre d'aperçus est ouverte à droite. Pince le trackpad pour zoomer, glisse pour te
   déplacer. Si tu ne la vois pas : Cmd + Maj + B sur Mac (Ctrl + Maj + B sur PC). »

## Mettre une page à jour
Relancer la même commande `apercus.py` (même `--nom`) : la fenêtre se met à jour toute seule en une seconde, sans
perdre son zoom. Regarde-la toi-même (capture d'écran du panneau) avant de lui poser ta question.

## Ce qu'une page contient
`.studio/carrousel/apercus/pages/<nom>.json` : `titre`, `sousTitre`, et des `rangees` (une par choix : `lettre`,
`nom`, `lignes`, `images`). Les pages sont écrites par `apercus.py` : pas besoin de les écrire à la main.
