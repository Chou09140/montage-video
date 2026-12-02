---
name: mon-style
description: Le style de montage de Maritchu (Maritchu Community manager) pour ses Reels Instagram, TikTok et Facebook. À charger avant tout montage, habillage ou rendu vidéo dans ce studio, et avant d'écrire un effets.json.
---

# Le style de Maritchu

Priorité : le motion design de ses inspirations, mais **naturel et humain** : « on ne doit pas voir que c'est fait
par l'IA ». Doux, chaleureux, jamais surchargé.
Les réglages lus par le moteur sont dans [style.json](style.json). Ce fichier explique le pourquoi.

## Deux styles : on demande à chaque vidéo
Avant chaque montage, lui demander (question à cocher) : **D — Animé et humain** ou **C — Confidence**.
- **D — Animé et humain** (par défaut, [style.json](style.json)) : tutos, conseils, astuces. Sous-titres
  « signature » (petits mots + mot fort en grand dans Fraunces), mot dit souligné, cartes et checklist, grain léger.
- **C — Confidence** : vidéos plus personnelles et posées. Mettre le contenu de [style-C.json](style-C.json) dans la
  clé `"style"` de l'effets.json de la vidéo : sous-titres sur une ligne, mot souligné, mot fort en Open Sans très gras,
  pas de rebond, peu d'effets (un titre et c'est tout).

## Règle d'or : doser selon le contenu
Équilibré : **3 ou 4 types d'animation au maximum par Reel**, de l'air entre deux animations, jamais deux cartes
l'une sur l'autre. On choisit ce que le contenu demande (un tuto chiffré : chiffre + checklist ; une confidence :
un titre et c'est tout). Les animations ne cachent jamais son visage.

## Sa DA (planche : Direction artistique/planche-da.png)
- Couleurs : lin #F5F1EA (fond, ~60 %), bleu brume #DCE5EA (doux, ~25 %), bleu nuit #1F3A4D (titres et textes,
  ~10 %), terracotta #B3693A (accent, ~5 % : bouton, mot fort, point final), bleu ardoise #6B7F8C (textes secondaires).
- Polices : Fraunces (titres), Open Sans (textes et sous-titres), Caveat (accent : un mot écrit à la main par titre).
- Signature des titres : un mot entre *étoiles* en Caveat. **Pas de point final** (ni dans les titres, ni après les chiffres : son choix du 02/12/2026), et ne pas écrire de point à la fin des textes de titres.
- Mots à bien écrire : Maritchu.

## Ce qu'elle aime (inspirations : Ma marque/inspirations.md)
- Les types d'animation de ses 3 Reels : étiquette d'accroche avec un mot en italique, mot fort en très gros sous
  les sous-titres, checklist qui se coche, bulles d'idées, bandeau « Étape 1 / 2 / 3 » pour les tutos, chiffres.
- Une touche humaine : écrit à la main (Caveat), vraies images (gîtes, montagne, coulisses) plutôt que de fausses
  interfaces d'applis.

## Ce qu'elle n'aime pas
- Le rendu « fait par l'IA » : trop d'éléments à la fois, interfaces trop parfaites, tout trop lisse.
- Les autres projets et anciens réglages de montage : ne pas s'en servir (elle l'a demandé le 02/12/2026).

## Activé (à doser selon le contenu)
- Sous-titres (D) : forme signature, mot fort dans la police de titre, mot dit souligné, taille normale.
- Accroche : **selon le contenu, à décider avec elle à chaque vidéo** (résultat + phrase choc, question, ou direct).
- Accroche sans sur-titre : **jamais de petit texte en capitales au-dessus du titre** (mettre `"surtitre": ""` dans l'effets.json ; son choix du 02/12/2026). Le titre seul, sans point final.
- Animations qu'elle a choisies : 1 Accroche (le titre s'écrit au début), 2 Slide titre plein écran sur fond lin,
  5 Chiffre qui défile, 6 Checklist (vidéo en petit, liste cochée sur sa voix), 7 Note façon iPhone qui se coche
  (`bibliotheque` type `note`), 8 Titre autocollant (`bibliotheque` type `autocollant`).
- Rebond : oui (léger).
- Grands titres : sur fond uni lin (`grandsTitres.fond: blanc`).
- Caméra : recadrage léger à chaque coupe ; **zooms rapides sur les mots forts : oui** (avec parcimonie, 2 ou 3 par
  vidéo, sur les vrais mots forts) ; pas d'avancée lente.
- Coupes : naturelles, avec de petites respirations (`coupes.pauseMax: 0.6`).
- Ambiance : grain léger et étalonnage chaleureux (pour le côté humain).
- Bruitages : sa famille de sons, discrets (tirés de ses sons Pixabay : swoosh, clic, pop, clavier d'iPhone ; un
  clavier d'ordinateur est en réserve dans Montage/3. Bruitages).
- Fin : son appel à l'action **change à chaque vidéo : le lui demander à chaque fois** (pas de carte de fin fixe).

## Désactivé (seulement si elle le demande pour une vidéo)
- Titre sur vidéo floutée et entrée en 3D, icônes et étincelles, transitions, avancée lente de la caméra,
  carte message (chat), carte gros chiffre, musique (elle l'ajoute sur Instagram ou TikTok).

## Dans le cloud
Le studio tourne dans le cloud (pas de panneau de droite) : montrer les aperçus en image ou en petite vidéo
(`apercus.py png` / `apercus.py mp4 styles`) envoyés dans la conversation. Si les bruitages manquent après une
nouvelle installation, les refaire :
`~/studio-outils/python/bin/python -I ~/studio-outils/moteur/outils/bruitages.py "Montage/3. Bruitages/swoosh.mp3" "Montage/3. Bruitages/clic.mp3" --pop "Montage/3. Bruitages/pop.mp3" --clavier "Montage/3. Bruitages/clavier-iphone.mp3"`.

Pour activer un effet désactivé sur une seule vidéo, le mettre dans le `effets.json` de cette vidéo (clé `"style"`)
plutôt que de changer ce skill. Si elle change d'avis pour toutes ses vidéos : modifier ce skill ET style.json.
