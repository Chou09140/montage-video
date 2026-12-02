# Recevoir ses fichiers (vidéos, sons, captures, logo)

Le plus simple pour elle : **glisser le fichier dans la conversation**. C'est toi qui le ranges ensuite au bon endroit
(copie ; ne déplace ni ne supprime jamais l'original) :
| Fichier | Où le ranger |
|---|---|
| sa vidéo à monter | `Montage/1. Vidéos brutes/` |
| un Reel qu'elle aime | `Montage/2. Inspirations/` |
| ses sons Pixabay | `Montage/3. Bruitages/` |
| capture de charte, logo, capture d'une police | `Direction artistique/` |
| sa vidéo de 5 s pour les aperçus | `Ma marque/` puis `apercus.py video "Ma marque/<fichier>"` |
| un script qu'elle a écrit | `Scripts/` |

- Une image glissée dans la conversation, tu la vois directement ; garde-en une copie dans `Direction artistique/` si elle sert
  (logo, charte).
- Après chaque rangement, dis-lui où c'est, en mots simples et avec le vrai nom de son dossier (« C'est rangé dans
  Création de contenu › Montage › 1. Vidéos brutes »).
- Si tu ne trouves pas le fichier ou ne peux pas le lire, regarde dans ses Téléchargements (les plus récents :
  `ls -t ~/Downloads | head`, ou `~/Téléchargements` selon le Mac) et copie-le depuis là. Le Mac peut demander
  « Claude souhaite accéder au dossier Téléchargements » : « Clique sur Autoriser. »

## Vidéo venant de l'app Photos (Mac) : bloquée
Une vidéo glissée depuis l'app Photos reste « sous clé » (chemin dans `Photos Library.photoslibrary`) : tu ne peux
pas la lire, c'est une protection normale du Mac. Ne force pas. Dis-lui :
> « Ton Mac protège les vidéos de l'app Photos. Ouvre ta vidéo dans Photos, puis menu Fichier › Exporter ›
> Exporter l'original non modifié, et choisis ton dossier Création de contenu › Montage › 1. Vidéos brutes (ou ton Bureau). Dis-moi "c'est fait". »
(Autre façon : glisser la vidéo depuis Photos vers le dossier `Montage/1. Vidéos brutes` ouvert dans le Finder ; ouvre-le pour elle.)

## Depuis son téléphone
- **iPhone vers Mac** : Photos › la vidéo › bouton Partager › AirDrop › son Mac : elle arrive dans Téléchargements.
- **iPhone vers PC** : câble + « Autoriser » sur l'iPhone, puis l'appli Photos de Windows › Importer ; ou Google
  Drive / WeTransfer depuis le téléphone.
- **Android** : câble, « Transfert de fichiers », dossier DCIM/Camera ; ou Google Drive.
- Toujours en « taille réelle » (jamais « taille réduite »).
