# Faire un carrousel (3 propositions, elle choisit)

> **IMPORTANT (son choix permanent, 17/12/2026)** : ses carrousels se créent DIRECTEMENT DANS CANVA, avec son kit de
> marque « Identité de marque ». Suis [reference/canva.md](reference/canva.md) pour tout ce qui est fabrication,
> propositions, rendus et retouches ; ce fichier sert pour le sujet, les questions et l'écriture des textes.
> Le moteur du kit (images) ne sert plus qu'en secours, si elle le demande.

Le cœur du kit. Elle te dit de quoi elle veut parler, tu écris tout et tu lui proposes **3 carrousels vraiment
différents**, l'un au-dessous de l'autre dans la fenêtre de droite. Elle choisit, tu ajustes, elle repart avec ses
images prêtes à poster (et la description de son post, si elle la veut).
Avant d'écrire : relis `Ma marque/profil.md` (cible, offre, ton, appel à l'action) et
[reference/ecriture.md](reference/ecriture.md).

## 0. TOUJOURS EN PREMIER : ses photos (son choix permanent, 09/12/2026)
Au tout début de CHAQUE nouveau carrousel, avant le sujet et avant d'écrire quoi que ce soit, demande-lui quelles
photos elle veut y mettre : « Avant de commencer : quelles photos tu veux dans ce carrousel ? Glisse-les ici (toi,
un lieu, une activité…). » (à cocher : « Je t'envoie mes photos (Recommandé) » / « Reprends celles que tu as déjà »
(liste ce qu'il y a dans `Photos/`) / « Pas de photo cette fois »). Ne saute jamais cette question, même si elle a
déjà donné son sujet. Range celles qu'elle envoie dans `Photos/` et regarde-les avant de les placer. Ensuite, ne lui
repose plus la question des photos à l'étape 2.

## 1. Son sujet
« Sur quoi tu veux que ton carrousel porte aujourd'hui ? » (à cocher) :
- « Je te donne mon sujet, tu écris tout (Recommandé) » → en texte libre : son sujet en une phrase.
- « J'ai une idée précise » → « Raconte-moi tout : ce que tu veux dire, slide par slide si tu l'as en tête. »
  Garde ses phrases presque mot pour mot ; tu ne fais que les raccourcir et les mettre en forme.
- « Je veux reprendre un carrousel vu sur les réseaux » → « Envoie-moi des captures de ses slides ici (toutes, si tu
  peux). » Range-les dans `Carrousels/<dossier>/inspiration/`. Regarde-les : nombre de slides, structure (accroche,
  points, preuve, appel à l'action), mise en page de chaque slide. On reprend la STRUCTURE et l'idée de mise en page,
  jamais les phrases ni le visuel à l'identique : son sujet, ses mots, sa DA.
- « Je n'ai pas d'idée, propose-moi des sujets » → 3 sujets tirés de son profil (ce qui bloque sa cible, une erreur
  fréquente, un résultat qu'elle obtient), à cocher.
Adapte toujours le sujet à SA cible : ses mots, ses problèmes, son envie (profil).

## 2. Les réglages (une seule série à cocher)
- « Combien de slides ? » : 5 / 7 (Recommandé) / 10 (Autre : le nombre qu'elle veut, de 3 à 20).
- « Le but de ce carrousel ? » : Donner un conseil (attirer de nouvelles abonnées) / Montrer un résultat (la preuve) /
  Vendre mon offre / Raconter mon histoire.
- « Des photos de toi dedans ? » : Oui, je t'en envoie / Oui, celles que tu as déjà / Non, sans photo.
  (Si elle en envoie : range-les dans `Photos/`, et regarde-les pour choisir lesquelles vont où.)
- « Ton appel à l'action ? » : son mot-clé habituel (Recommandé, écris-le dans la réponse) / Un autre / Aucun.
Si elle a déjà tout dit dans son message, ne repose pas les questions : fais-le.

## 3. Les 3 propositions
Dossier : `Carrousels/AAAA-MM-JJ <sujet en 3 ou 4 mots>/propositions/` avec `A.json`, `B.json`, `C.json`
(format en tête de `.studio/carrousel/outils/fabriquer.py`, exemples dans [modeles/exemples/](modeles/exemples/)).
Chacune a le même nombre de slides, un `nom` et 2 `lignes` qui disent en mots simples ce qui la rend différente.

**Les 3 doivent vraiment se différencier** (c'est ce qu'elle achète) :
- un angle différent : la couverture n'a pas la même accroche (une promesse, un chiffre, une question, une confidence…) ;
- une mise en page différente : jamais la même disposition à la même place dans les 3 ; chaque proposition mélange au
  moins 3 dispositions ; la couverture change de forme (classique, centrée, photo plein cadre, photo sur une moitié,
  gros chiffre) ;
- un rythme de fonds différent (clair et épuré ; alterné fond / doux ; contrasté avec du foncé).
**Ça doit faire moderne, comme ce qu'on voit sur Instagram aujourd'hui** : au moins 2 propositions sur 3 en
`"style": "moderne"` (le défaut) : très grands titres serrés qui remplissent la slide, un mot en italique de couleur,
un mot surligné DANS le titre, des fonds de couleur francs qui alternent (foncé, doux, accent), le numéro en pastille,
« Glisse → » sur chaque slide. Le style `"doux"` (plus éditorial, plus aéré) seulement si son ambiance s'y prête
(chic, très douce), et jamais pour les 3.
Des recettes pour t'inspirer (à mélanger, jamais toujours les mêmes) :
| Recette | Ce qu'on y met |
|---|---|
| Story-carrousel (le plus tendance) | couverture photo plein cadre + grand titre + annotation manuscrite (« spoiler : j'avais tort »), une date en grand sur fond foncé, une conversation en bulles (`messages`), une note scotchée (`note`), fin sur fond accent |
| Blocs de couleur | chaque slide sur un fond franc différent (foncé → doux → accent), titres énormes avec `[mot]` et `{mot}` surlignés, fin avec bouton |
| Pédagogique moderne | couverture promesse en très grand, liste numérotée, encadré pour l'astuce, gros chiffre, fin accent |
| Incarnée (avec ses photos) | photo plein cadre, photo sur une moitié, portrait rond pour un avis, texte sur fond foncé entre deux photos |
| Photo + interface (`ella`, très tendance) | ses photos en plein cadre un peu désaturées, titre énorme, et des bouts d'interface iPhone / Instagram en stickers : couverture `look` « selection » (titre sélectionné comme du texte + bulle), une slide `geant` (menu Copier, mot géant coupé, lignes en police machine à écrire + flèche en pointillés), une slide `objet` (mot géant en italique, boutons Republier / Partager, carte blanche), entre deux slides photo `moitie` ou `cercle`, fin `selection` avec la bulle « Commente [MOT] » |
| Avant / après | couverture question, le avant (fond foncé), le déclic (`messages` ou `note`), le après (chiffre), l'avis (citation) |
**Elle a des photos ? Mets-en beaucoup** : au moins une des 3 propositions est « Photo + interface » (`ella`), avec une
photo sur presque chaque slide, et les 2 autres ont au moins une couverture ou une slide photo. Cadre bien chaque photo
(`cadrage`, son visage visible) et regarde-les toutes dans la fenêtre. Exemple complet :
[modeles/exemples/carrousel-ella.json](modeles/exemples/carrousel-ella.json).
Sans photo : couverture en très grand titre sur fond foncé ou accent, et des `messages`, `note`, listes, chiffres.
Elle t'a envoyé des captures de carrousels qu'elle aime : c'est TA meilleure source. Reprends leurs codes visuels
(taille des titres, fonds, bulles, annotations…) avec les modèles du moteur, dans sa DA.

Puis : `$PY -I $OUTILS/apercus.py propositions "Carrousels/<dossier>/propositions"` et ouvre
`http://localhost:3220/?page=propositions` à droite ([reference/fenetre.md](reference/fenetre.md)).
Regarde-la toi-même (capture) : texte coupé, mot surligné qui déborde, photo mal cadrée (`cadrage`), slide trop
chargée. Corrige avant de la lui montrer.

## 4. Elle choisit
Dans la conversation, en 3 lignes : ce qui fait la différence entre A, B et C. Puis TOUJOURS cette invitation, avec
tes mots :
> Si aucune ne te plaît vraiment, ou si tu as plein d'idées en tête, n'hésite pas : envoie-moi des captures de
> carrousels que tu aimes, ou explique-moi tout ce que tu imagines, et je refais.
« Laquelle tu préfères ? » (à cocher) : A / B / C / « J'aimerais mélanger » (Autre : « la couverture de B avec le
reste de A », « C mais avec mes photos »…). Rappelle qu'elle peut zoomer dans la fenêtre (pincer le trackpad) pour
lire chaque slide.

## 5. Retouches
Elle parle comme à une collègue : « change le titre de la 3 », « plus court », « mets ma photo en couverture ».
Modifie le `.json` choisi et relance `propositions` : la fenêtre se met à jour. Autant de tours qu'elle veut, mais
propose de valider dès que ça lui plaît.

## 6. Les images à poster
`$PY -I $OUTILS/apercus.py choisir "Carrousels/<dossier>/propositions" <lettre>` → `slide-01.png`… dans
`Carrousels/<dossier>/`. Ouvre ce dossier pour elle (Mac `open "<dossier>"`, Windows `explorer.exe "<dossier>"`) et
dis-lui où il est avec le vrai nom de son dossier.
**Toujours ensuite : envoie les images dans son Canva, puis demande à Canva une version modifiable** (son choix permanent) : [reference/canva.md](reference/canva.md).
Dans le cloud (pas de dossier à ouvrir) : envoie-lui aussi les images dans la conversation.
**La description du post (la légende) : seulement si elle en a besoin** (choix de la créatrice du kit). Ne l'écris pas
d'office : demande-lui (à cocher) « Tu veux qu'on regarde ensemble pour écrire la description de ton post ? » :
« Oui, aide-moi » / « Non merci, je l'écris moi-même ». Si oui : écris-la avec ses mots (`legende` dans le `.json`
choisi, voir [reference/ecriture.md](reference/ecriture.md)), relance `choisir` (→ `legende.txt` à côté des images),
et montre-la dans la conversation pour qu'elle la copie. Si non : n'en parle plus.
Pour publier : « Envoie les images sur ton téléphone (AirDrop sur iPhone, ou Google Drive / WhatsApp à toi-même),
puis dans Instagram : + › Publication › choisis-les dans l'ordre (slide 1 d'abord), et écris ta description. Tu peux
aussi publier depuis instagram.com sur ton ordinateur. »
Progression (première fois) : `premier-contenu`, puis propose : « Tu veux aussi essayer ton premier set de stories,
maintenant ou une autre fois ? » → [stories.md](stories.md).
