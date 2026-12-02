# Étape 4 — Sa direction artistique (rapide et simple)

But : en 10 à 15 minutes, ses couleurs, ses polices et le nom de sa marque, choisis en les VOYANT dans la fenêtre de
droite ([../reference/fenetre.md](../reference/fenetre.md)). Les mêmes questions que le studio de montage.
Demandes de pages dans `.studio/carrousel/apercus/` ; exemples dans [../modeles/demandes/](../modeles/demandes/).
`$PY` et `$OUTILS` : voir [../reference/outils.md](../reference/outils.md).

## 0. Elle a déjà sa DA dans le studio de montage
`.claude/skills/mon-style/style.json` existe (et `Direction artistique/ma-da.md`) : les outils la lisent directement,
rien à refaire. Montre-la-lui en vrai : une page `couleurs` avec UNE seule palette (la sienne), ses polices et des
textes tirés de SON activité (titre « Ta DA en carrousel »). « Je garde ta DA telle quelle ? » (à cocher : « Oui,
parfait (Recommandé) » / « Je veux changer une couleur » / « Je veux changer une police »). Si elle garde tout :
progression `da` et `planche` (sa planche existe déjà) → [../carrousel.md](../carrousel.md). Si elle change quelque
chose : crée `Direction artistique/ma-da.json` (il passe alors avant le style du montage pour les carrousels) et
propose-lui de mettre aussi à jour son style de montage (avec son accord).

## 1. « Tu as déjà ta direction artistique ? »
Question à cocher :
- « Oui, j'ai mes couleurs et mes polices »
- « J'ai juste quelques éléments (un logo, une ou deux couleurs) »
- « Non, on la construit ensemble (Recommandé si tu n'as rien) »

## 2a. Elle a déjà une DA (ou des morceaux)
« Comment tu me la donnes ? » (à cocher) :
- **Ses codes couleur** (#…) et le nom de ses polices : en texte.
- **Une image de sa charte** (capture, PDF exporté en image, capture de son feed) : « Glisse-la ici, dans la
  conversation. » Regarde-la, garde une copie dans `Direction artistique/` et lis ses couleurs :
  `$PY -I $OUTILS/couleurs.py "Direction artistique/<image>"`.
- **Sa page Notion « DA »** : si tu as accès à Notion, lis la page ; sinon, demande-lui de copier-coller son contenu.
- **Son logo** : glissé dans la conversation (de préférence en PNG sur fond transparent) ; copie dans `Direction artistique/`.
Complète ce qui manque avec la partie 2b (souvent : les polices, ou une couleur d'accent). Montre ensuite UNE page
`couleurs` avec sa seule palette, pour qu'elle voie sa DA en vrai.

## 2b. On la construit ensemble
**Série 1 (à cocher)** :
- « Quelles couleurs tu aimes ? » (plusieurs choix) : Tons marron et beige / Tons roses / Tons bleus / Tons verts
  (+ Autre : « noir et blanc », « couleurs vives »…). Si elle coche plusieurs familles, propose de les marier.
- « Quelle ambiance ? » : Douce et chaleureuse / Chic et élégante / Énergique et moderne / Naturelle et apaisante.
- « Comment s'appelle ton compte ou ta marque ? » → texte libre si besoin (sinon son prénom).

**Série 2 : les polices**, avant les couleurs. Propose 3 duos de polices Google Fonts adaptés à son ambiance (une
police de titre, une police de texte, et si besoin une police d'accent en italique pour un mot par titre). Page
`duos` (une couverture, une slide et une story par duo, avec un vrai titre tiré de SON activité), avec une palette
neutre dans ses tons. Puis à cocher : « A » / « B » / « C ». Dans la question, rappelle : « Tu as vu une police qui te
plaît sur Instagram ou TikTok ? Envoie-moi une capture ici et je cherche la plus proche. »
- Capture d'une police : regarde l'image, reconnais le style (avec ou sans empattements, ronde, étroite, manuscrite…),
  propose 2 ou 3 polices Google Fonts proches dans une nouvelle page `duos`. Si c'est une police payante, dis-le
  simplement : « Celle-ci est payante, voici les plus proches en gratuit. » Si elle a acheté la police, elle peut
  t'envoyer le fichier (.ttf ou .otf) : voir [../reference/outils.md](../reference/outils.md), partie Polices.
Repères de duos (à adapter, jamais toujours les mêmes) : doux → Fraunces + Manrope ; chic → Cormorant Garamond +
Jost ; énergique → Syne + Work Sans ; naturel → Lora + Nunito Sans ; moderne → Space Grotesk + Inter ;
féminin graphique → Playfair Display + Poppins. Évite les polices illisibles en petit pour les textes.

**Série 3 : les couleurs, en carrousels.** Construis 3 palettes dans ses tons, chacune avec 6 rôles :
| Rôle | Part | Sert à |
|---|---|---|
| fond (clair) | ~60 % | fonds, slides |
| doux | ~25 % | cartes, encadrés, fonds doux |
| foncé | ~10 % | titres, textes, boutons, fonds forts |
| accent (signature) | ~5 % | point final des titres, mot surligné, pastilles, bouton |
| surAccent | — | le texte posé sur l'accent (blanc, ou foncé si l'accent est clair) |
| nuance | — | textes secondaires, petites mentions |
Règles : le foncé se lit très bien sur le fond (contraste fort) ; l'accent se voit sur le fond ; si l'accent est
clair, `surAccent` est foncé. Donne à chaque palette un joli nom (« Sauge et terracotta ») et 1 ligne d'ambiance
(`lignes`). Page `couleurs` (titre « Choisis tes couleurs ») : 3 rangées A, B, C, chacune avec une couverture, une
slide avec un mot surligné, une fin avec son appel à l'action, et une story, dans les polices choisies et avec des
textes tirés de SON activité. Puis à cocher : « A » / « B » / « C » / et en Autre : « le fond de A avec l'accent de
C »… Un seul tour d'ajustement si elle veut (« plus clair », « accent plus doux ») : refais la page avec le même nom,
elle se met à jour à droite. Ça doit rester rapide.

## 3. Son logo
« Tu as un logo ? » : Oui, je te l'envoie ici / Non, écris simplement mon nom.
Sans logo, son nom s'écrit en haut de ses slides, en petites capitales (rien à créer).

## Ce que tu enregistres
1. `Direction artistique/ma-da.md` (pour la lire) : les couleurs (nom, code, rôle, part, usage), les polices et leur
   rôle, le nom de la marque, le logo (s'il y en a un), 3 ou 4 règles simples (ex. « un seul mot en italique par
   titre »). Même format que le studio de montage : il pourra la reprendre.
2. `Direction artistique/ma-da.json` (pour les outils) :
   `{"marque": "…", "couleurs": {"fond", "doux", "fonce", "accent", "surAccent", "nuance"}, "polices": {"titre", "texte", "accent"}, "graisseTitre": 800}`
   (`graisseTitre` : 700 à 900 selon la police, plus bas si elle est déjà très grasse).
3. Les polices (déjà téléchargées par les pages ; sinon `$PY -I $OUTILS/polices.py "<titre>" "<texte>" "<accent>"`).
Progression : `da`. → [5-planche.md](5-planche.md)
