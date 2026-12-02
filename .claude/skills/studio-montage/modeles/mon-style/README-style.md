# Les réglages de style.json (lus par le moteur et l'éditeur)

| Clé | Ce que ça règle | Valeurs |
|---|---|---|
| `nom` | Nom du style | « Le style de Léa » |
| `marque.nom` | Nom affiché dans l'en-tête de son éditeur (un mot entre *étoiles* = police d'accent italique) | texte |
| `marque.logo` | Son logo (fichier rangé à côté de style.json) ; `null` = son nom écrit | `"logo.png"` ou `null` |
| `couleurs.noir` | Couleur foncée : texte des slides, fonds forts, fond de l'éditeur | `#…` |
| `couleurs.blanc` | Couleur claire : fond des slides plein écran | `#…` |
| `couleurs.accent` | Signature : point final, surlignage, pastilles, mot actif | `#…` |
| `couleurs.surAccent` | Texte posé sur l'accent (foncé si l'accent est clair) | `#…` |
| `couleurs.doux` | Couleur douce (cartes, halos de l'éditeur) | `#…` |
| `couleurs.grisTexte` / `grisDiscret` / `grisBordure` / `grisFond` | Texte des cartes / texte secondaire / bordures / fonds très clairs | `#…` |
| `polices.titre` / `texte` / `accentSerif` | Ses polices Google Fonts (accentSerif = un mot par titre, en italique) | noms exacts |
| `motsSurlignes` | Mots TOUJOURS surlignés (ex. le nom de sa marque) | liste |
| `motsABienEcrire` | Mots aidés à la transcription (prénom, marque, outils) | liste |
| `hashtags` | Hashtags de base proposés dans la légende (onglet Publier) | liste |
| `signature.pointFinal` | Point final des titres dans la couleur d'accent | true / false |
| `signature.contourPoint` | Fin contour foncé autour du point (utile si l'accent est très clair) | true / false |
| `coupes.pauseMax` | Les pauses plus longues sont resserrées au dérush | 0.35 serré, 0.6 naturel |
| `sousTitres.mise` | `signature` : petits mots + mot fort en grand dessous ; `ligne` : une ligne simple | |
| `sousTitres.motActif` | Mot en cours : `aucun`, `couleur` (accent), `trait` (souligné) | |
| `sousTitres.motsCles` | Mot fort : `titre` (police de titre) ou `texte-black` (police de texte très grasse) | |
| `sousTitres.hauteur` / `x` | Position du centre des sous-titres (0 = haut, 1 = bas ; 0,5 = milieu) | 0.64 / 0.5 |
| `sousTitres.taille` | Échelle | 0.85 à 1.15 |
| `sousTitres.motsParBloc` | Nombre de mots affichés à la fois | 3 à 6 |
| `animations.rebond` / `entree3D` / `particules` | Rebond des icônes et chiffres / titres flous qui entrent en 3D / particules autour des icônes | true / false |
| `grandsTitres.fond` | Titres plein écran : `blanc` (sa couleur claire) ou `flou` (sur la vidéo floutée) | |
| `camera.recadrageAChaqueCoupe` / `avanceLente` / `zooms` | Caméra | true / false |
| `transitions` | Lumière colorée et panoramique entre deux parties | true / false |
| `ambiance.grain` / `etalonnage` / `chapitres` / `carteFin` | Grain de film / couleurs retouchées / barre de chapitres / carte de fin avec son nom | true / false |
| `sons.actifs` / `volume` | Bruitages | true / false, 0 à 1 |
| `sons.whoosh` … `pop` | `{ "src": "sons/studio/whoosh.wav", "pic": 0.3 }` (écrit par bruitages.py) | |
| `musique.active` / `sousLaVoixDb` / `baisseQuandJeParleDb` | Musique de fond (fichier donné dans effets.json, clé `musique`) | false / 20 / 8 |

Une vidéo peut changer un réglage pour elle seule : clé `"style"` dans son effets.json (même forme, seulement ce qui change).
