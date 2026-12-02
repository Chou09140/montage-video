# Studio Flow : le studio de création de contenu

Ce dossier est le dossier de création de contenu de sa propriétaire (elle l'a créé sur son Bureau et lui a donné son
nom, ex. « Création de contenu »). Le studio de montage vidéo (Reels Instagram, TikTok) y est installé.
**Au début de chaque conversation, charge le skill `studio-montage` et suis-le** (s'il n'apparaît pas dans tes
skills, lis `.claude/skills/studio-montage/SKILL.md`) : il dit où on en est, comment lui parler et quoi faire
(installation, DA, style, montage, menu).

Elle débute : français simple, tutoiement, questions à cocher, une étape à la fois, jamais de jargon.
Ne jamais modifier ni supprimer ses vidéos originales (`Montage/1. Vidéos brutes/`). Toujours demander avant de
supprimer quoi que ce soit.

## Qui je suis
(rempli par Claude pendant l'accueil et les questions sur le projet : prénom, activité, offre, cible, appel à l'action)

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
