# Étape 4 — Sa direction artistique (rapide et simple)

But : en 10 à 15 minutes, ses couleurs, ses polices et le nom de sa marque, choisis en les VOYANT dans la page
d'aperçus à droite ([../reference/apercus.md](../reference/apercus.md)). Demandes dans `.studio/apercus/`.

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
Complète ce qui manque avec la partie 2b (souvent : les polices, ou une couleur d'accent). Montre ensuite UN
carrousel d'essai (page `carrousels` avec une seule palette, la sienne) pour qu'elle voie sa DA en vrai.

## 2b. On la construit ensemble
**Série 1 (à cocher)** :
- « Quelles couleurs tu aimes ? » (plusieurs choix) : Tons marron et beige / Tons roses / Tons bleus / Tons verts
  (+ Autre : « noir et blanc », « couleurs vives »…). Si elle coche plusieurs familles, propose de les marier.
- « Quelle ambiance ? » : Douce et chaleureuse / Chic et élégante / Énergique et moderne / Naturelle et apaisante.
- « Comment s'appelle ton compte ou ta marque ? » → texte libre si besoin (sinon son prénom).

**Série 2 : les polices**, avant les couleurs. Propose 3 duos de polices Google Fonts adaptés à son ambiance (une
police de titre, une police de texte, et si besoin une police d'accent en italique pour un mot par titre). Page
`duos` (titre « Choisis tes polices », une phrase tirée de SON activité), ouverte à droite. Puis à cocher :
« A » / « B » / « C ». Dans la question, rappelle : « Tu as vu une police qui te plaît sur Instagram ou TikTok ?
Envoie-moi une capture ici et je cherche la plus proche. »
- Capture d'une police : regarde l'image, reconnais le style (avec ou sans empattements, ronde, étroite, manuscrite…),
  propose 2 ou 3 polices Google Fonts proches dans une nouvelle page `duos`. Si c'est une police payante, dis-le
  simplement : « Celle-ci est payante, voici les plus proches en gratuit. » Si elle a acheté la police, elle peut
  t'envoyer le fichier (.ttf ou .otf) : voir [../reference/outils.md](../reference/outils.md), partie Polices.
Repères de duos (à adapter, jamais toujours les mêmes) : doux → Fraunces + Manrope ; chic → Cormorant Garamond +
Jost ; énergique → Syne + Work Sans ; naturel → Lora + Nunito Sans ; moderne → Space Grotesk + Inter ;
féminin graphique → Playfair Display + Poppins. Évite les polices illisibles en petit pour les textes.

**Série 3 : les couleurs, en carrousels.** Construis 3 palettes dans ses tons, chacune avec 5 rôles :
| Rôle | Part | Sert à |
|---|---|---|
| fond (clair) | ~60 % | fonds, slides |
| doux | ~25 % | cartes, blocs, fonds doux |
| foncé | ~10 % | titres, textes, boutons, fonds forts |
| accent (signature) | ~5 % | point final des titres, mot surligné, pastille |
| nuance | — | textes secondaires |
Règles : le foncé se lit très bien sur le fond (contraste fort) ; l'accent se voit sur le fond ; si l'accent est
clair, le texte posé dessus est foncé (`surAccent`). Donne à chaque palette un joli nom (« Sauge et terracotta ») et,
si utile, 1 ligne d'ambiance (`lignes`). Page `carrousels` (titre « Choisis tes couleurs ») : 3 carrousels de
3 slides (couverture, texte avec un mot surligné, appel à l'action) avec les polices choisies et des textes tirés de
SON activité et de SON appel à l'action. Puis à cocher : « A » / « B » / « C » / et en Autre : « le fond de A avec
l'accent de C »… Un seul tour d'ajustement si elle veut (« plus clair », « accent plus doux ») : réécris la page avec
le même nom, elle se met à jour à droite. Ça doit rester rapide.

## 3. Son logo pour l'éditeur
« Tu as un logo ? » : Oui, je te l'envoie ici / Non, écris simplement mon nom.
Sans logo, son éditeur affichera son nom dans sa police de titre (rien à créer).

## Ce que tu enregistres
1. `Direction artistique/ma-da.md` : les couleurs (nom, code, rôle, part, usage), les polices et leur rôle, le nom de la marque,
   le logo (s'il y en a un), 3 ou 4 règles simples (ex. « un seul mot en italique par titre »).
2. Les polices (déjà téléchargées par les aperçus ; sinon `$PY -I $OUTILS/polices.py "<titre>" "<texte>" "<accent>"`).
3. Son style : copie [../modeles/mon-style/style.json](../modeles/mon-style/style.json) dans
   `.claude/skills/mon-style/style.json` et remplis `marque`, `couleurs` (noir = foncé, blanc = fond, accent,
   surAccent, doux, grisTexte = foncé, grisDiscret = nuance, grisBordure = doux, grisFond = un fond très clair),
   `polices` (titre, texte, accentSerif = police d'accent, ou la police de titre s'il n'y en a pas) et
   `motsABienEcrire` (son prénom, sa marque). Logo : copie-le dans `.claude/skills/mon-style/logo.png` et mets
   `"logo": "logo.png"` dans `marque`. (La page d'aperçus prend alors ses couleurs et ses polices.)
Progression : `da`. → [5-planche.md](5-planche.md)
