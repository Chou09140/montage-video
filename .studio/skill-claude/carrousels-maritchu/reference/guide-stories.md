# Faire un set de stories (3 propositions, elle choisit)

> **IMPORTANT (son choix permanent, 17/12/2026)** : ses sets de stories se créent DIRECTEMENT DANS CANVA, avec son kit de
> marque « Identité de marque ». Suis [reference/canva.md](reference/canva.md) pour tout ce qui est fabrication,
> propositions, rendus et retouches ; ce fichier sert pour le sujet, les questions et l'écriture des textes.
> Le moteur du kit (images) ne sert plus qu'en secours, si elle le demande.

Comme pour un carrousel : elle te dit de quoi parle son set et ce qu'elle veut dire, tu lui proposes **3 sets
vraiment différents** l'un au-dessous de l'autre dans la fenêtre de droite, elle choisit, tu ajustes, elle repart
avec ses stories prêtes à poster. Avant d'écrire : relis `Ma marque/profil.md` et
[reference/ecriture.md](reference/ecriture.md) (partie stories).

## 1. Son sujet et ce qu'elle veut dire
« Ton set de stories, c'est pour… ? » (à cocher) :
- « Raconter quelque chose (mes coulisses, mon histoire, ma journée) »
- « Vendre mon offre »
- « Faire réagir (sondage, questions) »
- « Partager un conseil »
Puis en texte libre : « Dis-moi ce que tu veux raconter, avec tes mots, même en vrac. » Ses phrases à elle comptent :
garde-les presque mot pour mot (ton naturel, comme si elle parlait), tu ne fais que couper et mettre en forme.
Elle a vu un set de stories qu'elle aime ? « Envoie-moi des captures ici » : on reprend l'idée, jamais à l'identique.

## 2. Les réglages (une série à cocher)
- « Combien de stories ? » : 3 / 5 (Recommandé) / 7 (Autre : le nombre qu'elle veut).
- « Des photos de toi ? » : Oui, je t'en envoie / Oui, celles que tu as déjà / Non, sans photo.
- « Un moment pour faire réagir ? » : Un sondage (Recommandé) / Une boîte à questions / Un mot-clé à m'écrire en
  message / Rien.
- « Ton appel à l'action à la fin ? » : son mot-clé habituel (Recommandé) / Un autre / Aucun.

## 3. Les 3 propositions
Dossier : `Stories/AAAA-MM-JJ <sujet en 3 ou 4 mots>/propositions/` avec `A.json`, `B.json`, `C.json`
(`"format": "stories"`, exemples dans [modeles/exemples/](modeles/exemples/)), chacune avec un `nom` et 2 `lignes`.
**Vraiment différentes** : une autre première story (une confidence sur photo, une phrase forte centrée, une question),
un autre mélange (photo avec voile, photo en carte, fond uni centré, liste, conversation en bulles, note, sondage,
mot-clé), un autre rythme (tout en photos ; alterné photo / fond uni ; épuré sur fonds unis). Jamais la même
disposition à la même place dans les 3.
**Toujours au moins une proposition « film » (la plus tendance)** : chaque story = une de ses photos en plein écran
avec le voile foncé, un grand titre serré avec un mot en italique de couleur et le point final, un mot surligné dans
le texte, ses parenthèses en petit italique ; elle raconte son histoire story après story (comme une série). Option :
`etiquette` (« MON HISTOIRE · 2/7 ») au-dessus du titre, seulement si elle aime. Style `"moderne"` par défaut.
Une story = une idée, très peu de texte (on la lit en 3 secondes). Le sticker (sondage, questions) se pose dans
Instagram : la story `interaction` lui laisse la place (`sticker`), le moteur montre l'emplacement en pointillés dans
la fenêtre seulement.

`$PY -I $OUTILS/apercus.py propositions "Stories/<dossier>/propositions"` puis `http://localhost:3220/?page=propositions`
à droite. Regarde-la toi-même avant de la lui montrer.

## 4. Elle choisit, tu ajustes
En 3 lignes, ce qui fait la différence entre A, B et C, puis TOUJOURS l'invitation :
> Si aucune ne te plaît vraiment, ou si tu as plein d'idées en tête, n'hésite pas : envoie-moi des captures de
> stories que tu aimes, ou explique-moi tout ce que tu imagines, et je refais.
« Lequel tu préfères ? » : A / B / C / « J'aimerais mélanger ». Retouches comme pour un carrousel (modifier le
`.json`, relancer `propositions`).

## 5. Les stories à poster
`$PY -I $OUTILS/apercus.py choisir "Stories/<dossier>/propositions" <lettre>`
→ `story-01.png`… et `a-faire.txt` (les stickers à ajouter, story par story) dans `Stories/<dossier>/`. Envoie aussi
les stories dans son Canva, puis demande à Canva une version modifiable (toujours, son choix permanent) : [reference/canva.md](reference/canva.md). Ouvre le
dossier pour elle et dis-lui, en clair :
« Envoie-les sur ton téléphone (AirDrop, Google Drive…), puis poste-les une par une dans l'ordre. Sur la story n° 3,
ajoute le sticker Sondage (« Oui, tout le temps » / « Non, jamais ») dans l'espace laissé libre. »
