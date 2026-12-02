# Étape 6 — Son style de montage

But : son skill `mon-style` (le pourquoi, en mots) + son `style.json` (les réglages lus par le moteur). Beaucoup de
questions à cocher, toujours avec « Autre », et TOUT se choisit en le voyant bouger dans la page d'aperçus à droite
([../reference/apercus.md](../reference/apercus.md)). Annonce le programme : « On va choisir ton style en 4 temps :
tes inspirations, ton style de base, tes réglages, tes sons. Environ 15 minutes. »

## 1. Ses inspirations (IMPORTANT : ne pas sauter)
> « Envoie-moi 2 à 5 Reels dont tu aimes le montage (même s'ils ne parlent pas de ton sujet). Le plus simple :
> **colle simplement leur lien ici** (bouton Partager › Copier le lien, dans Instagram ou TikTok). Tu peux aussi
> faire un enregistrement d'écran depuis ton téléphone et me l'envoyer. Et pour chacun, dis-moi ce que tu aimes
> et ce que tu n'aimes pas : c'est ce qui m'aide le plus à faire des vidéos qui te ressemblent. »

- **Un lien** : ouvre-le dans le panneau de droite (navigate) et regarde le Reel en entier : captures d'écran
  régulières pendant la lecture (toutes les secondes environ), et lis la légende. Si Instagram demande de se
  connecter : « Connecte-toi à Instagram dans le panneau de droite (tu ne le feras qu'une fois), puis dis-moi
  "c'est fait". » (Tu ne tapes jamais ses identifiants toi-même.) Si ça bloque encore : enregistrement d'écran.
- **Un enregistrement d'écran** : iPhone : « Ouvre le Centre de contrôle (glisse du coin en haut à droite vers le
  bas), touche le bouton rond d'enregistrement, lance le Reel, puis arrête. » Android : « Glisse deux fois du haut
  vers le bas, touche "Enregistrement d'écran". » Elle l'envoie comme une vidéo
  ([../reference/fichiers.md](../reference/fichiers.md)) ; range-le dans `Montage/2. Inspirations/` et analyse-le avec les
  planches d'images ([../reference/outils.md](../reference/outils.md), « Regarder une vidéo »).

Pour chaque Reel, regarde attentivement :
- sous-titres : position, taille, couleur, majuscules ou minuscules, mot par mot ou par ligne, mot mis en valeur ;
- animations : titres, icônes, émojis, chiffres, cartes, captures d'écran, zooms, transitions ;
- rythme : coupes serrées ou respirations, durée totale, accroche des 2 premières secondes ;
- ambiance : sobre ou chargé, couleurs, musique.
Fais-lui un résumé court, une ligne par Reel : « Ce que je vois » + « Ce que tu aimes » → « Ce que je te propose
d'en garder ». Rappelle la règle : on reprend les principes, jamais une copie ; tout reste dans SA DA.
Note tout dans `Ma marque/inspirations.md` (il servira à chaque montage).

## 2. 5 secondes d'elle (facultatif) pour des aperçus parlants
> « Pour que tu voies les styles sur TOI, envoie-moi une petite vidéo de 5 secondes de toi, face caméra (pas besoin
> de parler). Si tu préfères, je fais les aperçus sur un fond neutre à tes couleurs. »
À cocher : « Je t'envoie 5 secondes de moi (Recommandé) » / « Fond neutre ». Vidéo reçue : copie dans `Ma marque/`,
puis `$PY -I $OUTILS/apercus.py video "Ma marque/<fichier>"`. Fond neutre : `apercus.py video` (sans fichier).
(Si elle a déjà envoyé sa vidéo test, tu peux aussi en prendre 5 secondes.)

## 3. Son style de base : A, B ou C
Copie [../modeles/apercus/recettes.json](../modeles/apercus/recettes.json) dans `.studio/apercus/`, adapte le
`texte` (une phrase de SON sujet, un [mot-clé], un _mot_ souligné) et les titres, puis page `styles` nommée
`styles`, ouverte à droite. Chaque style est une carte : sa lettre, son nom, 3 lignes qui disent concrètement ce
qu'il fait, et un extrait de 4 secondes qui tourne en boucle dans ses couleurs et ses polices :
- **A — Sobre et premium** : sous-titres discrets + un mot fort, slide pleine page sur la phrase forte, pas de rebond.
- **B — Tuto dynamique** : mot dit en couleur, icônes et chiffres qui rebondissent, plus de rythme.
- **C — Confidence et émotion** : sous-titres en ligne, mot souligné, titres sur la vidéo floutée, lent et posé.
Si ses inspirations pointent ailleurs, remplace un style par « D — D'après tes inspirations » (même format).
Question à cocher : « Quel style te ressemble le plus ? » (recommande celui qui colle à ses inspirations).

## 4. Ses réglages, question par question
Pars du style choisi (réponse recommandée = celle du style ou de ses inspirations). Quand un choix se voit, montre-le
dans une page `styles` à 2 ou 3 cartes (même modèle que les styles, une seule chose qui change).

**Série « sous-titres »**
- Forme : « Petits mots + le mot fort en grand dessous » (`mise: signature`) / « Une ligne simple » (`mise: ligne`).
- Mot fort : « Dans ma police de titre » (`motsCles: titre`) / « Dans ma police de texte, en très gras » (`texte-black`).
- Mot en train d'être dit : « Rien » (`motActif: aucun`) / « En couleur d'accent » (`couleur`) / « Souligné » (`trait`).
- Taille : Plus petit (`taille: 0.85`) / Normal (1) / Plus grand (1.15). (La position se règle dans l'éditeur, à la souris.)

**Série « coupes et caméra »**
- Les blancs : « Tout serré, rythmé » (`coupes.pauseMax: 0.35`) / « Naturel, avec des respirations » (0.6).
- Recadrage à chaque coupe (léger changement de cadre qui rend les coupes invisibles) : Oui (Recommandé) / Non.
- Lente avancée de la caméra dans chaque plan : Oui / Non.
- Zooms rapides sur les mots forts : Non (Recommandé, plus pro) / Oui.

**Série « animations »** : la galerie, page `styles` nommée `animations` (copie
[../modeles/apercus/galerie.json](../modeles/apercus/galerie.json), adapte les textes à son sujet) : les 8 animations
tournent en boucle, numérotées. Puis :
- « Quelles animations tu aimes ? » (plusieurs choix, en 2 questions de 4 : 1 à 4, puis 5 à 8).
- « Les titres plein écran : sur un fond uni (ta couleur claire) ou sur ta vidéo floutée ? » (`grandsTitres.fond`).
- « Effets en plus ? » (plusieurs choix) : rebond (`animations.rebond`), petites particules autour des icônes
  (`particules`), entrée en 3D des titres (`entree3D`), transitions entre deux parties (`transitions`).

**Série « dosage et structure »**
- Dosage : « Sobre : 1 ou 2 animations par vidéo » / « Équilibré : 3 ou 4 (Recommandé) » / « Dynamique : 4 et plus de rythme ».
- Accroche : « Le résultat d'abord + une phrase choc en gros (Recommandé) » / « Une question » / « Je commence directement ».
- Fin : son appel à l'action (repris de son profil) affiché en gros, mot surligné, avec une carte ? Oui / Non.
- Musique : « Pas de musique, je l'ajoute sur Instagram (Recommandé) » / « Une musique douce sous ma voix ».

## 5. Ses bruitages (au choix)
« Tu veux des petits sons discrets sur les animations (un souffle quand un titre arrive, un clic sur une checklist) ? »
Oui (Recommandé) / Non (`sons.actifs: false`, on passe).
Si oui, elle télécharge 2 sons gratuits sur Pixabay (on ne fournit pas de sons : chacune a les siens) :
> « Va sur pixabay.com/fr/sound-effects. Tape **swoosh** dans la recherche, écoute, et télécharge un souffle doux et
> court (moins d'une seconde, pas un bruit de sabre). Puis tape **mouse click** et télécharge un clic net et discret.
> Si Pixabay te demande de te connecter, crée un compte gratuit. Ensuite, glisse tes 2 sons ici, dans la
> conversation (ou dis-moi simplement "c'est fait", je les retrouve dans tes Téléchargements). »
> En bonus, si tu en trouves qui te plaisent : un **pop**, une **étincelle** (sparkle) et un bruit de **clavier**.
Range-les dans `Montage/3. Bruitages/` ([../reference/fichiers.md](../reference/fichiers.md)), puis
`$PY -I $OUTILS/bruitages.py "Montage/3. Bruitages/<swoosh>" "Montage/3. Bruitages/<clic>" [--pop …] [--scintillement …] [--clavier …]` :
toute la famille est fabriquée (whoosh, whoosh court, montée, impact, scintillement, clic, pop, et pour la
bibliothèque de l'éditeur : whoosh lent, swipe, double clic, clavier) et son style est mis à jour. Explique-lui :
« À partir de tes sons, j'ai créé toute une famille de bruitages assortis : une vraie identité sonore. »
Si un son ne lui plaît pas, elle en envoie un autre et tu relances.

## 6. Création de son skill de style
1. Mets à jour `.claude/skills/mon-style/style.json` avec toutes ses réponses (modèle commenté :
   [../modeles/mon-style/README-style.md](../modeles/mon-style/README-style.md)).
2. Écris `.claude/skills/mon-style/SKILL.md` à partir de [../modeles/mon-style/SKILL-modele.md](../modeles/mon-style/SKILL-modele.md) :
   SES mots, ce qu'elle aime / n'aime pas (inspirations), son dosage, son appel à l'action, ses animations activées et
   désactivées. C'est sa « bible » de montage : précise et concrète.
3. Montre-lui le résultat à droite : une page `styles` nommée `mon-style` avec 3 cartes de SON style (ses
   sous-titres, une animation choisie, sa fin), et un résumé en 5 lignes dans la conversation. Question :
   « C'est bien toi ? » : Oui, parfait (Recommandé) / Je veux changer quelque chose.
Progression : `style`. → [7-editeur.md](7-editeur.md)
