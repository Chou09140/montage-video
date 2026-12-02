# Recevoir ses fichiers (photos, captures, logo)

Le plus simple pour elle : **glisser le fichier dans la conversation**. C'est toi qui le ranges ensuite au bon endroit
(copie ; ne déplace ni ne supprime jamais l'original) :
| Fichier | Où le ranger |
|---|---|
| ses photos pour un carrousel ou des stories | `Photos/` (garde son nom, ou un nom simple : `cafe-terrasse.jpg`) |
| captures d'un carrousel ou de stories qu'elle aime | `Carrousels/<dossier>/inspiration/` ou `Stories/<dossier>/inspiration/` |
| capture de charte, logo, capture d'une police | `Direction artistique/` |

- Une image glissée dans la conversation, tu la vois directement : regarde-la (cadrage, visage, place pour le texte)
  avant de choisir où elle va. Pour une photo en `plein` ou en story avec voile, règle `cadrage` [x, y] (0 à 1) pour
  garder le visage visible ; en story, mets le texte du côté où il ne cache pas le visage (`zone`).
- Photos au format HEIC (iPhone) : Pillow ne les lit pas toujours. Convertis-les en JPG
  (Mac : `sips -s format jpeg "<photo>.heic" --out "Photos/<nom>.jpg"`), sans toucher à l'original.
- Après chaque rangement, dis-lui où c'est, en mots simples et avec le vrai nom de son dossier (« C'est rangé dans
  Création de contenu › Photos »).
- Si tu ne trouves pas le fichier ou ne peux pas le lire, regarde dans ses Téléchargements (les plus récents :
  `ls -t ~/Downloads | head`) et copie-le depuis là. Le Mac peut demander « Claude souhaite accéder au dossier
  Téléchargements » : « Clique sur Autoriser. »
- Photo glissée depuis l'app Photos (Mac) et illisible : « Ouvre ta photo dans Photos, puis Fichier › Exporter ›
  Exporter 1 photo, et choisis ton dossier Création de contenu › Photos. Dis-moi "c'est fait". »
- Depuis son téléphone : AirDrop (iPhone vers Mac), Google Drive, ou WhatsApp à elle-même. Toujours en taille réelle.
