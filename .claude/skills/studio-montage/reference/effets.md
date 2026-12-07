# Une vidéo = un effets.json

Rangé dans `Montage/En cours/<nom>/effets.json`. Les temps sont en secondes sur la vidéo DÉJÀ coupée (derush.mov), ou calés
sur un mot : `"@mot"` (début du mot), `"@mot:fin"`, `"@mot#2"` (2e fois que le mot est dit), `"@mot+0.3"`,
`"@mot-0.1"`. Pour `end`, `"@mot"` = la fin du mot. Le moteur sait tout faire ; SON style décide de ce qui est activé.

## Base
```json
{
  "video": "derush.mov",
  "duree": 38.4,
  "coupes": [4.2, 9.8, 15.1],
  "texte": "Tu dors mal ? Voici [trois] postures pour t'endormir en cinq minutes ... Commente _SOMMEIL_ et je t'envoie le programme.",
  "style": { "sousTitres": { "motActif": "couleur" } },
  "legende": "…"
}
```
- `texte` : ce qui est dit, mot pour mot, dans l'ordre (TOUS les mots). `[mot]` = mot fort (sous-titre en grand) ;
  `_mot_` = surligné dans la couleur d'accent. Les nombres peuvent s'écrire en chiffres (« 5 », « 22h01 »).
  composer.py en tire `mots` (calés au centième). Pour recaler après une correction du texte : supprimer `mots`.
- `coupes` : les raccords du dérush (temps dans derush.mov) : la caméra se recadre à chacun. Si la clé manque et que
  la vidéo est `derush.mov`, composer.py les calcule tout seul depuis `coupes.json`.
- `style` : surcharge du style pour cette vidéo seulement.

## Le catalogue des animations (à doser : 3 ou 4 types par vidéo au maximum)
| Animation | Clé | Quand l'utiliser |
|---|---|---|
| Accroche (sur-titre + titre qui s'écrit) | `"accroche": {"start": 0, "end": "@mot", "surtitre": "Mon astuce", "titre": "Monté en *5* minutes."}` | 2 premières secondes, le résultat ou la phrase choc. Options : `"taille"` (px, 112 par défaut), `"haut"` (0 à 1), `\n` dans le titre = retour à la ligne (ex. `"Un élément indispensable\n*pour réussir sur vos réseaux sociaux*"`, taille 64, haut 0.05 : 2 lignes au-dessus de la tête) |
| Slide titre plein écran / titre sur vidéo floutée | `"titres": [{"start": "@et", "end": "@change:fin", "texte": "Et *là*, tout change.", "fond": "blanc"}]` (`"flou"` possible) | 1 ou 2 phrases fortes ; la slide tombe PENDANT les mots qu'elle illustre |
| Icône (rebond, particules) | `"icones": [{"start": "@mot", "end": "@autre:fin", "icone": "etoile", "x": 0.75, "y": 0.3}]` — icônes : etoile, scintillement, check, eclair, coeur, bulle, lecture | un mot positif, une astuce |
| Chiffre qui défile | `"chiffres": [{"start": "@cinq", "end": "@minutes:fin", "valeur": 5, "suffixe": " min", "label": "par Reel", "y": 0.3}]` (`prefixe` possible) | un résultat, un prix, un gain |
| Carte checklist | `"cartes": [{"type": "checklist", "start": …, "end": …, "titre": "Ton Reel", "items": [{"texte": "…", "at": "@mot"}]}]` | une liste dite à l'oral (chaque coche tombe sur son mot) |
| Carte message (chat) | `{"type": "chat", "start": …, "end": …, "assistant": "Claude", "message": "…", "reponse": "…"}` | montrer une demande à une IA, un message reçu |
| Carte gros chiffre | `{"type": "chiffre", "start": …, "end": …, "valeur": 120, "suffixe": " k", "label": "vues"}` | un chiffre très fort, vidéo réduite au-dessus |
| Carte entonnoir | `{"type": "entonnoir", "start": …, "end": …, "titre": "…", "etapes": [{"label": "Vues", "valeur": "120 k"}]}` | un parcours en étapes chiffrées |
| Zoom rapide | `"zooms": [{"start": "@mot-0.1", "end": "@mot+0.8", "force": 0.25}]` | seulement si `camera.zooms` est activé |
| Transition | `"transitions": [{"at": 15.1, "type": "lumiere"}]` (`"panoramique"`) | seulement là où le contenu change vraiment, sur un raccord |
| Chapitres | `"chapitres": [{"start": 0, "titre": "Le problème"}]` | si `ambiance.chapitres` est activé |
| Carte de fin | `"fin": {"start": 36.5, "sousTitre": "Léa *Yoga*."}` | si `ambiance.carteFin` est activé |
| Musique | `"musique": "musique/ma-musique.mp3"` (fichier dans le dossier de travail) | si `musique.active` |
| Bruitage posé à la main | `"bruitages": [{"son": "swipe", "at": 4.2}]` — sons : whoosh, whoosh_court, whoosh_lent, swipe, scintillement, pop, clic, double_clic, frappe | un geste, un écran tapé ; joue même si les bruitages automatiques sont coupés |
| Animations de la bibliothèque (sous-titres animés, widgets, note, messages sur un téléphone, carte 3D, peinture, révélation en points…) | `"bibliotheque": [{"type": "…", "start": …, "end": …}]` — détail : [bibliotheque.md](bibliotheque.md) | quand elle colle un prompt « Bibliothèque : », ou pour varier ses montages |

Titres : un mot entre `*étoiles*` s'écrit dans sa police d'accent, en italique ; le point final prend sa couleur
d'accent. Les sous-titres sont cachés pendant les slides et les cartes. Positions `x`, `y` : 0 à 1 (0,5 = milieu) ;
évite le bas (y > 0,8) et le bord droit (x > 0,85), cachés par Instagram.

## L'appel à l'action (fin)
Elle le dit à l'oral ; dans `texte`, le mot à commenter est entouré de `_ _` (surligné) et en `[ ]` si on le veut en
grand. Si son style le prévoit, une carte l'accompagne en même temps (ex. checklist « Ce que tu reçois » ou chat).
