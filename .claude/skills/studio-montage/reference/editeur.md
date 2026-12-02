# L'éditeur de montage (dans le panneau de droite)

Son éditeur = le même pour toutes les clientes, habillé automatiquement avec SA DA : fond dans sa couleur foncée,
halos dans ses couleurs, ses polices, son logo (ou son nom) et « MONTAGE » à côté. Les couleurs viennent de son
`style.json` (`couleurs`, `polices`, `marque`) ; pour retoucher seulement l'éditeur : clé `editeur`
(`{"fond": "#…", "clair": "#…", "accent": "#…", "doux": "#…", "secondaire": "#…"}`).

## Lancer l'éditeur
1. Déjà lancé ? `curl -s http://localhost:3210/api/projets` répond → passer au 2.
   Sinon, en arrière-plan (outil Bash, run_in_background), depuis son dossier (celui ouvert dans Claude) :
   - Mac : `exec node "$HOME/studio-outils/moteur/remotion/editeur/serveur.mjs" --studio "$PWD" --port 3210`
   - Windows : `node "$USERPROFILE/studio-outils/moteur/remotion/editeur/serveur.mjs" --studio "$(pwd -W)" --port 3210`
   Attendre la ligne « Éditeur prêt ».
2. L'ouvrir dans le panneau de droite de l'app Claude : outil du navigateur intégré (preview_start avec
   `url` = `http://localhost:3210/?projet=<dossier dans Montage/En cours/>`, ou navigate si le panneau est déjà ouvert).
   Si cet outil n'existe pas : l'ouvrir dans son navigateur (`open <adresse>` sur Mac, `start <adresse>` sur Windows).
3. Dire à la cliente : « Ton éditeur est ouvert à droite. Si tu ne le vois pas : Cmd + Maj + B sur Mac
   (Ctrl + Maj + B sur PC), ou le bouton du panneau en haut à droite. »
Port 3210 occupé par autre chose : prendre le suivant libre (3211, 3212…, même commande avec `--port`), et utiliser ce port partout ensuite (éditeur et page d'aperçus).

Le même serveur sert la page d'aperçus (`/apercus?page=<nom>`, [apercus.md](apercus.md)) : lance-le dès la fin
de l'installation et laisse-le tourner.

## Ce qu'elle y trouve (pour la visite guidée)
- **En haut** : son logo et « Montage » ; le choix de la vidéo ; les flèches annuler / rétablir (Cmd + Z,
  Maj + Cmd + Z) ; le bouton **Exporter**.
- **À gauche** : « Vidéo originale » (sa vidéo coupée, sans habillage) et « Vidéo éditée » (l'aperçu exact de
  l'export), le bouton lecture et le curseur du temps.
- **À droite, des onglets** :
  - **Script** : tout ce qu'elle dit, ligne par ligne. Outils : *Mot fort* (le mot en grand), *Surligner*, *Ligne*
    (où le sous-titre change de ligne ; « Joindre » / « Séparer »), *Corriger* (une faute de transcription),
    *Couper* (un mot barré disparaît de la vidéo).
  - **Animations** : la liste de ses animations ; cliquer pour modifier le texte ou le moment. **Ajouter** ouvre le
    catalogue : chaque animation s'anime sur un bout de SA vidéo (les aperçus se préparent environ une minute la
    première fois) ; un clic la place là où la lecture est arrêtée.
  - **Sous-titres** : taille, forme, et le cadre en pointillés à déplacer dans l'aperçu.
  - **Son** : bruitages automatiques, volume, et une bibliothèque de bruitages (whoosh, swipe, clic, clavier…) à
    glisser dans la frise, au moment voulu.
  - **Publier** : une légende proposée (à copier) et les hashtags.
- **En bas** : la frise avec sa vidéo qui défile en images, puis une ligne par famille (sous-titres, animations,
  slides, sons) ; le zoom en bas à droite. On peut y déplacer les éléments à la souris.
- Tout s'enregistre tout seul (et l'original reste gardé dans `versions/`).

## Bon à savoir
- L'export arrive dans `Montage/Vidéos finies/AAAA-MM-JJ-<vidéo>.mp4` ; le bouton « Voir la vidéo » l'affiche dans le Finder / l'Explorateur.
- Elle peut cliquer dans l'éditeur pendant que tu travailles : ne « corrige » jamais ses modifications sans lui demander.
- Après une modification de l'effets.json par toi : recharger la page de l'éditeur.
- Vérifier une coupe sur un extrait court : sur une phrase entière, Whisper « rajoute » parfois le mot supprimé d'après le sens.
