# Étape 5 — Sa planche de direction artistique

Une belle page qui résume sa DA : elle la voit à droite, la valide, et la garde en image (pour la partager en story).

## Fabrication
Écris `.studio/apercus/planche.json` (format en tête de `apercus.py`, type `planche`) :
- `marque` : son nom ; un mot entre *étoiles* s'écrit dans sa police d'accent en italique (ex. « Léa *Yoga* »),
  seulement si ça lui va (sinon son nom tel quel) ;
- `sousTitre` : « Direction artistique · version 1 » ;
- `couleurs` : les 3 couleurs principales (`groupe` « principale », avec `part` et `usage`), la signature
  (`groupe` « signature », la couleur d'accent, `part` 5) et 1 ou 2 nuances (`groupe` « nuance ») ;
- `polices` : `titre`, `texte`, `accent` ;
- `exempleTitre` : un vrai titre pour ELLE, tiré de son activité, avec un mot entre *étoiles* et un point final
  (ex. « Ton yoga, *enfin* chez toi. ») ;
- `regles` : ses 3 ou 4 règles de DA, courtes ;
- `palette` : `fond`, `doux`, `fonce`, `accent`, `surAccent`.
Dans les textes, mets une espace insécable avant « % » (« 5 % »).
1. Page à droite : `$PY -I $OUTILS/apercus.py page planche .studio/apercus/planche.json --nom planche`, puis ouvre
   `/apercus?page=planche`. Regarde-la (textes coupés, contrastes, fautes) avant de lui demander son avis.
2. Copie à garder : `$PY -I $OUTILS/apercus.py png planche .studio/apercus/planche.json --sortie "Direction artistique/planche-da.png"`.

## Validation (à cocher)
« Ta planche te plaît ? » : « Oui, elle est parfaite (Recommandé) » / « Je veux changer une couleur » /
« Je veux changer une police » / Autre. Ajuste (style.json et da.md aussi) et réécris la page : elle se met à jour.
Une fois validée, dis-lui où elle est rangée, avec le vrai nom de son dossier : « Ta planche est enregistrée en image
dans ton dossier Création de contenu › Direction artistique (planche-da.png) : tu peux la partager en story. »
Progression : `planche`. → [6-style.md](6-style.md)
