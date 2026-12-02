# Écrire des carrousels et des stories qui marchent

Toujours pour SA cible, avec SON ton (profil), en tu ou en vous comme elle. Phrases courtes, mots simples, du concret.
Pas de formules toutes faites (« Spoiler », « Personne n'en parle », « Arrête de… ») sauf si c'est sa façon de parler.

## La mise en forme du texte (dans les .json)
- `*mot*` : le mot d'accent, dans sa police d'accent en italique. **Un seul par titre**, le mot qui porte l'émotion.
- `[mot]` ou `[deux mots]` : surligné de sa couleur d'accent. **Un par slide au maximum**, sur le mot clé (dans le
  titre ou dans le texte). Jamais une phrase entière.
- `{mot}` : surlignage doux (sa couleur douce, le texte garde sa couleur), pour un 2e mot plus discret.
- `annotation` : un petit mot « écrit à la main » (« spoiler : j'avais tort », « sauf que… »), 2 à 6 mots, une ou
  deux fois par carrousel au maximum.
- Pas d'emoji dans les slides (les polices ne les affichent pas : le moteur les retire) ; ils vont dans la légende.
- Un point final au titre devient le point de couleur (sa signature) : finis les titres par « . » (ou « ? », « ! »).
- `petit` : une parenthèse en italique, pour un aparté (« (oui, même les light) »).
- Les espaces avant « ? ! : ; » et dans « » sont gérées seules : écris normalement, en français.

## Combien de texte
| | Titre | Texte |
|---|---|---|
| Couverture | 4 à 10 mots | rien, ou une ligne |
| Slide de contenu | 3 à 8 mots | 1 à 2 phrases (25 mots max) |
| Liste | 3 à 6 mots | 3 à 5 points de moins de 12 mots |
| Story | 4 à 12 mots | 1 phrase (20 mots max) |
Le moteur réduit le texte s'il déborde, mais un texte court est toujours plus beau : coupe plutôt que réduire.

## Le carrousel
1. **Couverture** : arrêter le pouce. Une promesse concrète (« 3 postures pour mieux dormir. »), un chiffre, une
   question qui la concerne, ou une confidence. Elle doit donner envie de glisser.
2. **Contenu** : une idée par slide, dans un ordre logique (le problème → pourquoi → quoi faire), ou une liste.
   La slide 2 relance la curiosité (« La 3e, presque personne ne la connaît. »).
3. **Preuve** (si elle en a) : un chiffre vrai, un avis de cliente (avec son accord), un avant / après. Jamais de
   chiffre inventé : demande-lui ses vrais résultats.
4. **Fin** : une seule action, son appel à l'action (« Commente SOMMEIL et je t'envoie le programme »), en bouton.
Les 3 buts :
- **Conseil** : couverture promesse, 3 à 7 conseils, fin « enregistre ce post » ou mot-clé.
- **Preuve** : couverture résultat, le avant, ce qui a changé, le après, l'avis, fin mot-clé.
- **Vente** : couverture le problème de sa cible, ce que ça lui coûte, la solution (son offre, sans prix sauf si elle
  le veut), ce qu'elle y gagne, une preuve, fin mot-clé.
- **Histoire** : couverture confidence, les étapes de son histoire (une par slide), la leçon, fin chaleureuse.

## La légende (dans `legende` du .json choisi)
3 à 6 lignes : une première ligne qui reprend l'accroche autrement, 2 ou 3 lignes de valeur ou d'histoire, puis
l'appel à l'action (le même que la dernière slide). 1 ou 2 emojis maximum, s'ils vont avec son ton. 3 à 5 hashtags de
sa niche à la fin si elle en utilise (demande-lui la première fois).

## Les stories
- Une story = une idée, lue en 3 secondes. Elle parle comme à une amie : « je », ses mots, ses parenthèses.
- **Raconter** : le moment (photo), ce qu'elle a ressenti, ce qui a changé, une question pour faire réagir.
- **Vendre** (séquence) : intriguer (une situation que vit sa cible) → montrer qu'elle comprend → la preuve → l'offre
  (ce que ça change) → le mot-clé à lui écrire en message. Une seule offre par set.
- **Faire réagir** : une question simple avec un sondage à 2 réponses, ou une boîte à questions ; puis la suite
  promise (« je vous montre les résultats demain »).
- **Conseil** : le problème, 3 points en liste, une story « tu veux la suite ? » avec mot-clé.
- Le sticker (sondage, questions, lien) se pose dans Instagram : prévois la place (story `interaction` avec
  `sticker`), et écris dans `stickerTexte` ce qu'elle mettra dedans (« Oui, tout le temps / Non, jamais »).
