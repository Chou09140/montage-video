# 🎬 Mémo — Ton skill de montage vidéo (version cloud)

Tout se passe sur **claude.ai/code**, depuis ton ordinateur (navigateur) **ou ton téléphone** (app Claude, onglet Code).
Rien à installer : le montage se fait sur une machine dans le cloud.

## 1. Démarrer une session de montage
1. Ouvre **claude.ai/code** et crée une **nouvelle session**.
2. Choisis l'environnement **« montage-video »** et le dépôt **Chou09140/montage-video**.
   (La 1re minute, la session installe les outils toute seule : c'est normal.)

## 2. Monter une vidéo
1. Ajoute tes rushes en **pièces jointes** (une ou plusieurs prises, dans l'ordre).
   Tu peux aussi joindre des photos ou vidéos d'illustration en précisant « B-roll ».
2. Écris simplement :
   > **Monte cette vidéo**
3. Claude te demande **ton appel à l'action pour cette vidéo** (commenter un mot, s'abonner, enregistrer, lien en bio…) et te propose 2 idées. Il change à chaque vidéo.
4. Quelques minutes plus tard, tu reçois :
   - **la vidéo finale** prête à publier ;
   - la version **sans animations** et la piste des **effets sonores** (pour CapCut) ;
   - **le résumé** : ce qui a été coupé et ajouté, avec les minutages.
   Sur demande : les **animations seules sur fond transparent** (fichier lourd).

💡 Filme en **1080p** plutôt qu'en 4K : les fichiers s'envoient beaucoup plus vite et la qualité reste parfaite pour les Reels.

## 3. Demander des modifications
Parle normalement, par exemple :
- « Moins de coupes, c'est trop rapide » / « Plus nerveux »
- « Remets la phrase sur les hashtags »
- « Change la couleur des titres en orange » / « Mets les titres en blanc »
- « Sous-titres plus petits »
- « Plus doux, comme ma vidéo Black Friday » / « Plus dynamique, comme la vidéo Claude »
- « Enlève la to-do liste et mets une liste manuscrite »
- « Ajoute un zoom quand je dis "le plus important" »
- « Change l'appel à l'action : bouton "COMMENTE REELS" »
- « Donne-moi aussi les animations sur fond transparent »

Après chaque correction, Claude te propose de **retenir ta préférence** : réponds « oui » et elle est enregistrée dans ton dépôt GitHub pour toutes tes prochaines vidéos.

## 4. Retoucher dans CapCut (kit fourni à chaque montage)
Tu reçois toujours, en plus de la vidéo finale, **un seul dossier compressé `…_kit_capcut.zip`** (double-clique dessus pour l'ouvrir) qui contient :
- `…_sans_animations.mp4` : le montage brut (coupes faites)
- `…_animations_fond_vert.mp4` : les animations et sous-titres sur fond vert
- `3_effets_sonores.mp3` : les bruitages seuls (ils sont aussi déjà inclus dans le fichier 2)
- `…_sous_titres.srt` : les sous-titres en texte

Dans CapCut (téléphone ou ordinateur), tout se place à **0:00** :
1. Nouveau projet → importe `…_sans_animations.mp4`.
2. **Superposition** → ajoute `…_animations_fond_vert.mp4`, mets-le en plein écran, puis **Supprimer l'arrière-plan → Incrustation chromatique** (Chroma key) → touche le vert → intensité ≈ 20–30.
3. Les effets sonores sont déjà dans le calque vert : rien à faire.
4. Tu peux maintenant déplacer, couper, ajouter de la musique…
Pour retoucher le texte des sous-titres toi-même : demande « le calque sans sous-titres », puis dans CapCut **Texte → Sous-titres → Importer** le fichier `.srt`.

ℹ️ Un vrai « projet CapCut » tout prêt n'est pas possible : CapCut garde son format de projet fermé et chiffré. Le kit ci-dessus est la solution la plus proche.

## 5. Bon à savoir
- Tout est **gratuit** (Whisper, FFmpeg, Remotion — licence gratuite pour les indépendants).
- Une vidéo d'1 min 30 prend environ **10 minutes** en tout (transcription + rendu).
- Les deux styles de référence sont enregistrés : **dynamique** (vidéo « Claude ») et **doux** (vidéo « Black Friday »).

---

# 🖼️ Mémo — Ton skill de carrousels Canva

## Créer un carrousel
Dans une session (même dépôt), écris simplement par exemple :
> **Fais-moi un carrousel sur les 5 erreurs des CM freelance quand ils fixent leurs tarifs**

Tu peux aussi donner tes notes en vrac, le texte d'un Reel ou une légende existante.
1. Claude te propose **le plan, les textes de chaque slide, la légende et les hashtags**.
2. Tu corriges ce que tu veux, puis tu dis « ok ».
3. Claude crée le carrousel dans ton Canva et te donne **le lien Canva** + la légende à copier.

## Retouches
« Change l'accroche », « la slide 3 est trop longue », « ajoute un conseil sur… » : Claude modifie le carrousel déjà créé.
Comme pour les vidéos, il te propose de **retenir tes préférences** pour les prochains carrousels.

## Tes photos et ton style
- Joins **2 à 6 photos** (toi, tes lieux, tes clients) quand tu demandes un carrousel : c'est ce qui le rend humain. Sans photo, Claude pioche dans ta banque photos Canva ou fait des slides sur fond crème.
- Claude génère chaque slide dans ton style (étiquettes vert sauge, typo serif, flèches dessinées) avec ton kit de marque, puis les **assemble en un seul carrousel**.
- Quand un carrousel te plaît beaucoup, dis-le : il devient une **référence** et les suivants s'en inspirent.
