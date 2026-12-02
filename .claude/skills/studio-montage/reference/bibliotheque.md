# La bibliothèque d'animations

Elle a une page « Ta bibliothèque d'animations » dans son espace de formation : chaque animation y tourne en
boucle, avec un bouton « Copier le prompt ». Quand elle colle un de ces prompts (il commence toujours par
« Bibliothèque : »), ajoute l'animation demandée à la vidéo en cours, dans la liste `"bibliotheque"` de son
`effets.json`, puis relance le rendu comme d'habitude et montre-lui le résultat dans son éditeur.

- Si elle ne dit pas sur quelle vidéo : prends la vidéo ouverte dans son éditeur (la plus récente de
  `Montage/En cours/`) ; s'il n'y en a aucune, demande-lui laquelle.
- Si elle ne dit pas à quel moment : propose 2 ou 3 moments qui collent au sens (questions à cocher), en citant ses
  phrases. Une animation tombe PENDANT les mots qu'elle illustre et finit avec son dernier mot.
- Les temps se calent sur ses mots, comme partout : `"@mot"`, `"@mot:fin"`, `"@mot#2"`, `"@mot+0.3"`.
- Les couleurs et les polices viennent toutes seules de SON style : n'écris jamais de couleur.
- Remplace les textes d'exemple du prompt par les siens (ses chiffres, son activité, son mot à commenter). Ne montre
  jamais de faux chiffres comme s'ils étaient les siens : demande-lui ses vrais chiffres (vues, abonnés).
- Dose : 3 ou 4 types d'animation par vidéo au maximum, sinon c'est chargé.
- Durées conseillées : 1,5 à 3 s pour un effet, 1 à 1,4 s pour la révélation en points.

## Les noms de la page → le type à écrire
| Nom dans le prompt | Objet |
|---|---|
| « machine à écrire », « éditorial », « pastilles pop », « fumée », « notifications », « mot géant », « avion en papier », « néon » | `sous-titres` avec `style` : `machine`, `editorial`, `pastilles`, `fumee`, `notifications`, `geant`, `avion`, `neon` |
| « widgets iPhone » | `widgets` |
| « note qui se coche » | `note` |
| « titre autocollant » | `autocollant` |
| « zoom avec chiffres » | `zoom-chiffres` |
| « graphiques en verre » | `graphiques` |
| « messages qui s'empilent » | `messages` |
| « carte 3D » | `carte-3d` |
| « peinture à l'encre » | `peinture-encre` |
| « boule qui pilote le téléphone » | `boule-blanche` |
| « un Reel en couches » | `reel-couches` |
| « révélation en points » | `revelation-points` |

Si un prompt contient encore des `[crochets]` (elle a oublié de les remplacer), demande-lui ce qu'elle veut y mettre
avant de monter.

## Les animations
Chaque objet a `"type"`, `"start"`, `"end"` (secondes ou `"@mot"`) et ses champs à lui. Les champs marqués (option)
peuvent être omis.

### Sous-titres animés (remplacent ses sous-titres pendant la plage)
`{"type": "sous-titres", "style": "<style>", "start": "@mot", "end": "@autre:fin"}`
Styles : `machine` (machine à écrire), `editorial` (option `"compteur": "02 / 05"`), `pastilles` (pastilles pop),
`fumee` (les mots partent en fumée), `notifications` (chaque phrase dans une notification en verre), `geant` (le mot
fort en très grand : mets ce mot en `[ ]` dans `texte`), `avion` (un avion en papier écrit les mots), `neon`
(enseigne néon). Option `"y"` : hauteur du centre (0 à 1).

### Autour d'elle (sur sa vidéo, sans rien poser sur sa tête)
| Animation | Objet |
|---|---|
| Widgets iPhone | `{"type": "widgets", "start": …, "end": …, "jour": "LUNDI", "date": "12", "vues": "12,4K", "abonnes": "+320", "carte": "Montage en cours", "demande": "ajoute mes widgets"}` (`demande` option : la barre de saisie en verre ; elle remplace les sous-titres pendant ce temps) |
| Note iPhone qui se coche | `{"type": "note", "start": …, "end": …, "titre": "Ma vidéo de demain", "items": [{"texte": "accroche en 3 s", "at": "@accroche"}, {"texte": "une seule prise"}]}` (`y` : haut de la note de 0 à 1, pour la placer plus bas que la tête ; `taille` : échelle, 0,72 par défaut) |
| Titre autocollant | `{"type": "autocollant", "start": …, "end": …, "texte": "FACE CAMÉRA", "sousTexte": "quand tu veux juste parler"}` (`y` option) |
| Zoom par-dessus l'épaule avec chiffres | `{"type": "zoom-chiffres", "start": …, "end": …, "cartes": [{"label": "Vues", "de": 2000, "a": 114000}, {"label": "Abonnés", "de": 300, "a": 1200}]}` (1 ou 2 cartes ; la caméra zoome puis glisse) |
| Graphiques en verre | `{"type": "graphiques", "start": …, "end": …, "courbe": {"label": "Vues", "de": 20000, "a": 159000}, "anneau": {"label": "Non-abonnés", "valeur": 29}, "nombre": {"label": "Comptes touchés", "de": 0, "a": 668000}, "barres": [3, 5, 8, 6, 9]}` (chaque champ en option) |

### Plein écran (la vidéo et ses sous-titres sont cachés pendant l'effet)
| Animation | Objet |
|---|---|
| Messages qui s'empilent (téléphone sur une table) | `{"type": "messages", "start": …, "end": …, "messages": [{"texte": "tu l'as monté comment ??"}, {"texte": "envoie-moi le lien stp 🙏"}, {"texte": "MOT", "fort": true}]}` (`at` par message en option ; `heure`, `date` en option) |
| Carte 3D avec trajet | `{"type": "carte-3d", "start": …, "end": …, "destination": "Mon studio", "distance": "1,2 km", "duree": "14 min à pied", "bouton": "Go"}` |
| Peinture à l'encre | `{"type": "peinture-encre", "start": …, "end": …, "lignes": ["FAIT AVEC", "CLAUDE"]}` |
| Boule blanche qui pilote le téléphone | `{"type": "boule-blanche", "start": …, "end": …, "bouton": "Mode montage", "curseur": "Montage", "notifications": [{"app": "Montage", "titre": "Montage terminé", "texte": "Ta vidéo est prête"}], "mot": "studio"}` (3 s conseillées) |
| Un Reel ouvert en couches | `{"type": "reel-couches", "start": …, "end": …, "titre": "Un Reel, *ouvert*."}` (option `couches`: 5 × `{"titre", "detail"}` ; sa vidéo apparaît sur la dernière couche) |

### Transition
`{"type": "revelation-points", "start": …, "end": …}` : des points dans sa couleur d'accent recouvrent l'image puis
s'ouvrent sur la suite. À poser sur un raccord (une coupe), 1 à 1,4 s.

## Exemple
```json
"bibliotheque": [
  {"type": "sous-titres", "style": "neon", "start": 0, "end": "@vidéo:fin"},
  {"type": "note", "start": "@demain", "end": "@poster:fin", "titre": "Ma vidéo de demain",
   "items": [{"texte": "accroche en 3 s", "at": "@accroche"}, {"texte": "une seule prise", "at": "@prise"}]},
  {"type": "messages", "start": "@résultat", "end": "@commente:fin",
   "messages": [{"texte": "tu l'as monté comment ??"}, {"texte": "SOMMEIL", "fort": true}]}
]
```
