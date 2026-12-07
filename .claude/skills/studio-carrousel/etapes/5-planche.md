# Étape 5 — Sa planche de direction artistique

Une belle page qui résume sa DA : elle la voit à droite, la valide, et la garde en image (pour la partager en story).
(Elle a déjà sa planche du studio de montage : saute cette étape.)

## Fabrication
Écris `.studio/carrousel/apercus/planche.json` (exemple : [../modeles/demandes/planche.json](../modeles/demandes/planche.json)) :
- `marque` : son nom ; un mot entre *étoiles* s'écrit dans sa police d'accent en italique (ex. « Léa *Yoga* »),
  seulement si ça lui va (sinon son nom tel quel) ;
- `sousTitre` : « Direction artistique · version 1 » ;
- `couleurs` : ses couleurs dans l'ordre fond, doux, foncé, accent, nuance (`nom`, `hex`, `part`, `usage` court) ;
- `exempleTitre` : un vrai titre pour ELLE, tiré de son activité, avec un mot entre *étoiles* et un point final
  (ex. « Ton yoga, *enfin* chez toi. ») ;
- `regles` : ses 3 ou 4 règles de DA, courtes.
La palette et les polices sont lues dans `Direction artistique/ma-da.json`.
Puis : `$PY -I $OUTILS/apercus.py planche .studio/carrousel/apercus/planche.json --sortie "Direction artistique/planche-da.png"`
→ page `planche` à droite ET image gardée. Regarde-la (textes coupés, contrastes, fautes) avant de lui demander son avis.

## Validation (à cocher)
« Ta planche te plaît ? » : « Oui, elle est parfaite (Recommandé) » / « Je veux changer une couleur » /
« Je veux changer une police » / Autre. Ajuste (ma-da.json et ma-da.md aussi) et refais la planche : elle se met à
jour à droite. Une fois validée, dis-lui où elle est rangée, avec le vrai nom de son dossier : « Ta planche est
enregistrée en image dans ton dossier Création de contenu › Direction artistique (planche-da.png) : tu peux la
partager en story. »
Progression : `planche`. → son premier carrousel : [../carrousel.md](../carrousel.md)
