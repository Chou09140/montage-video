# Studio Flow : le studio de création de contenu

Ce dossier est le dossier de création de contenu de sa propriétaire (elle l'a créé sur son Bureau et lui a donné son
nom, ex. « Création de contenu »). Le studio de montage vidéo (Reels Instagram, TikTok) y est installé.
**Au début de chaque conversation, charge le skill `studio-montage` et suis-le** (s'il n'apparaît pas dans tes
skills, lis `.claude/skills/studio-montage/SKILL.md`) : il dit où on en est, comment lui parler et quoi faire
(installation, DA, style, montage, menu).

Elle débute : français simple, tutoiement, questions à cocher, une étape à la fois, jamais de jargon.
Ne jamais modifier ni supprimer ses vidéos originales (`Montage/1. Vidéos brutes/`). Toujours demander avant de
supprimer quoi que ce soit.

**Garder la version principale à jour (son choix permanent, 02/12/2026)** : chaque nouvelle conversation repart de la
branche `main`. Quand une conversation a modifié son dossier (DA, style, kit, contenus finis…), à la fin de chaque étape
terminée : commit, push sur la branche de la session, puis ouvre une pull request vers `main` et fusionne-la
(`gh api -X PUT repos/Chou09140/montage-video/pulls/<n>/merge -f merge_method=merge`), sans lui redemander. Dis-le-lui en
une phrase simple (« C'est enregistré pour tes prochaines conversations »).

## Qui je suis
Maritchu, community manager freelance spécialisée tourisme et outdoor : elle se lance (pas encore de clients), propose
des prestations de CM aux hébergeurs, gîtes et prestataires d'activités, sûrement des formations plus tard.
Publie sur Instagram, Facebook, TikTok ; ton chaleureux et proche, tutoiement.
Appel à l'action : différent à chaque vidéo, à lui demander.
Son studio tourne dans le cloud (claude.ai/code, environnement « montage-video ») : son Mac de 2015 ne peut pas
installer l'app Claude. Les outils s'installent tout seuls au début de chaque session (script de l'environnement) ;
à la main : `bash .studio/moteur/outils/installer-linux.sh tout` (Python du studio :
`~/studio-outils/python/bin/python`). Pas de panneau de droite ni d'éditeur visuel : les aperçus s'envoient en image (`apercus.py png`) ou en petite vidéo
(`apercus.py mp4 styles`), et les retouches se demandent dans la conversation.

## Ma marque et mon style
- Profil : `Ma marque/profil.md` — inspirations : `Ma marque/inspirations.md`
- DA : `Direction artistique/ma-da.md` et `Direction artistique/planche-da.png`
- Style de montage : skill `.claude/skills/mon-style/` (SKILL.md + style.json), à charger avant tout montage.
- Où on en est : `.studio/progression.json`.

## Les dossiers (noms en clair : c'est elle qui les voit)
- `Ma marque/` son profil · `Direction artistique/` sa planche, ses couleurs, ses polices, son logo · `Scripts/` ses scripts
- `Montage/1. Vidéos brutes/` ses vidéos · `Montage/2. Inspirations/` les Reels qu'elle aime · `Montage/3. Bruitages/` ses 2 sons
- `Montage/En cours/<vidéo>/` un dossier par vidéo · `Montage/Vidéos finies/` les vidéos finies
- `.studio/` la mécanique (progression, aperçus, moteur d'origine du kit, installé dans `~/studio-outils/moteur`)


## Widget « Aperçu du feed » (Notion, 21/12/2026)
Sa grille Instagram de 3 colonnes dans les portails clients Notion : un Worker Cloudflare à elle
(`https://apercu-feed.marichoux15.workers.dev/?db=<id de la base calendrier du client>`), code dans
`.studio/widget-feed/worker.js` (elle le colle elle-même dans l'éditeur Cloudflare ; clé Notion en secret `NOTION_TOKEN`,
connexion Notion « Aperçu du feed », lecture seule). Il lit la case « Photo du feed » (photo de couverture du Reel ou
slide 1 du carrousel), trie par « Date de Publication », enlève les stories et les publications passées (dès le
lendemain de leur date, son choix du 25/12/2026), montre toujours au moins 9 cases.
Pour un nouveau client : elle coche son portail dans l'onglet « Accès » de la connexion, puis on remplace la grille sous
« Visuel du feed : » de sa page Calendrier éditorial par un embed avec l'id de SA base calendrier (dans le template :
`2426f84ad78681b18de6eaadfd1e7e3e`).

<!-- kit-carrousel -->
## Kit Carrousel : mes carrousels et mes sets de stories Instagram
**Au début de chaque conversation, charge aussi le skill `studio-carrousel` et suis-le** (s'il n'apparaît pas dans
tes skills, lis `.claude/skills/studio-carrousel/SKILL.md`) : il dit où on en est et quoi faire.
Si le studio de montage est aussi installé ici, le menu propose les deux : monter une vidéo, faire un carrousel,
faire un set de stories.
- Où on en est : `.studio/carrousel/progression.json`.
- Ses carrousels et stories se créent DIRECTEMENT dans son Canva, avec son kit de marque « Identité de marque » (son choix, 17/12/2026) : `.claude/skills/studio-carrousel/reference/canva.md`.
  Ils ne sont PAS gardés dans la mémoire du dossier (`Carrousels/`, `Stories/` et les aperçus sont dans `.gitignore`) :
  Canva et la conversation suffisent. Ses photos (`Photos/`), elles, sont gardées pour être réutilisées.
- Elle a aussi ce kit en skill dans son compte Claude (pour les conversations Claude classiques) : skill
  `carrousels-maritchu`, source dans `.studio/skill-claude/carrousels-maritchu/`, à importer depuis
  `Skill Claude - carrousels-maritchu.zip`. Il contient une COPIE de sa DA, de son profil, de ses polices et du moteur :
  quand l'un d'eux change ici, mets la copie à jour, refais le zip (dossier `carrousels-maritchu` à la racine du zip),
  envoie-le-lui et dis-lui de le réimporter dans Claude (remplacer l'ancien).
- Dossiers : `Carrousels/<date sujet>/` et `Stories/<date sujet>/` (images prêtes à poster),
  `Photos/` ses photos, `Ma marque/` son profil, `Direction artistique/` sa DA.
<!-- /kit-carrousel -->
