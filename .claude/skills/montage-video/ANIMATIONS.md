# Catalogue des animations (motion.json → "events")

Champs communs : `type`, `start` (s), `end` (s, facultatif — durée par défaut sinon), `son: false` pour couper l'effet sonore, `volume` (1 = normal), `theme` ("clair" | "sombre") pour forcer la couleur d'un élément, `sous_titres: false` pour masquer les sous-titres pendant cet élément.

Zones de l'écran : **haut** (titres, mots-clés, chiffres, to-do, cartes, étiquettes), **milieu-bas** (sous-titres), **bas-gauche** (lower third), **bas-centre** (appel à l'action). Un seul élément à la fois dans la zone du haut.

| type | rôle | paramètres | durée conseillée |
|---|---|---|---|
| `titre_intro` | gros titre lettre par lettre sur la 1re phrase | `surtitre`, `titre`, `style` (marque/or/orange) | 1,8–3 s |
| `mot_cle` | mot-clé géant (comme « PLUS BESOIN DE / LOGICIELS ») | `surtitre`, `mot`, `style` | 1,2–2,2 s |
| `chiffre` | compteur animé quand un chiffre est cité | `valeur` (nombre), `depart`, `prefixe`, `suffixe` (« % », « k », « € »), `decimales`, `legende` (manuscrite) | 1,8–2,5 s |
| `todo` | to-do liste qui se coche au fil de la voix | `titre` (ex. « Monté dans… »), `items`: [{`texte`, `at` (s, moment où c'est dit)}] | toute l'énumération + 0,8 s |
| `carte` | carte d'étapes avec chargement puis ✓ | `titre`, `titre_fin`, `sous_titre`, `etapes` (2–4 mots) | 2–3,5 s |
| `pastilles` | 2 rangées de pastilles qui défilent | `mots` (4–8 mots courts), `y` (facultatif, défaut 820) | 1,8–3 s |
| `etiquette` | étiquette suspendue qui se balance (prix, coût, « gratuit ») | `surtitre`, `mot`, `x` (0–1, défaut 0.62) | 1,8–2,5 s |
| `legende` | petite note manuscrite + flèche dessinée | `texte`, `x`, `y` (0–1), `fleche` (gauche/droite/bas/aucune) | 1,5–2,5 s |
| `zoom` | zoom sur le visage | `style` : `doux` (progressif), `punch` (immédiat), `viseur` (zoom + cadre caméra REC) ; `force` (1.08–1.3) | 1,5–4 s |
| `transition` | écran plein aux couleurs de la marque entre 2 parties | `surtitre`, `mot`, `numero` (ex. « 02 ») | 1,0–1,4 s |
| `flash` | balayage de bandes colorées | — | 0,4–0,6 s |
| `cta` | bouton + curseur qui clique + flèche + phrase | `bouton`, `texte`, `icone` (lien/fleche/coeur/message/plus/cloche/enregistrer/partage/aucune) — le texte change à chaque vidéo, demandé à Maritchu, `fleche` (true/false) | 3–5 s (jusqu'à la fin) |
| `titre_section` | style « doux » (2e vidéo de référence) : titre gras + sous-ligne manuscrite qui s'écrit, sticker facultatif | `titre` (`\n` pour aller à la ligne), `sous_titre`, `sticker` (ex. « -50% »), `align` (centre/gauche), `y` | 2,5–4 s |
| `liste_manuscrite` | liste « – texte » écrite à la main au fil de la voix | `titre`, `items`: [{`texte`, `at`}], `y` | toute l'énumération + 1 s |
| `sticker` | pastille ronde inclinée qui « pop » | `texte`, `x`, `y` (0–1), `taille` (px, défaut 150), `couleur` (orange/teal/navy/gold/rust ou #hex) | 1,5–2,5 s |
| `image` | B-roll fourni (images/vidéos du dossier `broll/` à côté des rushes) | `fichier`, `mode` : `plein` (plein écran, zoom lent) ou `incrustation` (carte arrondie inclinée), `position` (bas/haut) | 1–2,5 s |

**Deux ambiances possibles** (on peut les mélanger) :
- **Dynamique** (1re référence) : `titre_intro`, `mot_cle`, `todo`, `carte`, `pastilles`, `transition`, zooms `punch`/`viseur`.
- **Douce / esthétique** (2e référence) : `titre_section`, `liste_manuscrite`, `sticker`, `image`, zooms `doux`, moins d'éléments.
Si le dossier contient `broll/`, regarde chaque image (outil Read) et place-la quand le sujet correspondant est évoqué.

`lower_third` se règle à part (clé racine `lower_third`) : `nom`, `titre`, `start`, `end`.

Effets sonores automatiques : whoosh (intro, transitions, flash), pop (mots-clés, cartes, CTA), clic (cases cochées, clic du CTA), tic-tic + ding (chiffres), swoosh (lower third, pastilles, étiquette).

## Exemple
```json
{
  "sous_titres": true,
  "lower_third": null,
  "events": [
    {"type": "titre_intro", "start": 0, "end": 2.6, "surtitre": "3 erreurs qui tuent", "titre": "tes Reels"},
    {"type": "chiffre", "start": 7.1, "end": 9.2, "valeur": 3, "legende": "erreurs à éviter"},
    {"type": "zoom", "start": 9.5, "end": 11.5, "style": "punch", "force": 1.18},
    {"type": "transition", "start": 12.0, "end": 13.2, "surtitre": "erreur", "mot": "n°1", "numero": "01"},
    {"type": "mot_cle", "start": 14.2, "end": 15.8, "surtitre": "pas de", "mot": "accroche", "style": "orange"},
    {"type": "todo", "start": 30.0, "end": 36.5, "titre": "Ta checklist", "items": [
      {"texte": "Une accroche en 2 s", "at": 30.4}, {"texte": "Des sous-titres", "at": 32.1}, {"texte": "Un appel à l'action", "at": 34.0}]},
    {"type": "cta", "start": 52.3, "end": 56.0, "bouton": "Commente GUIDE", "icone": "message", "texte": "et je t'envoie le guide en DM"}
  ]
}
```
