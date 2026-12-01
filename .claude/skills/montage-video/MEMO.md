# 🎬 Mémo — Ton skill de montage vidéo

## 1. Monter une vidéo
1. Mets tes rushes (une ou plusieurs prises) dans **un dossier par vidéo**.
   Si tu as plusieurs fichiers, nomme-les dans l'ordre : `01.mov`, `02.mov`…
2. Ouvre Claude Code et écris simplement :
   > **Monte la vidéo du dossier Vidéos/astuces-reels**
3. Claude te demandera **ton appel à l'action** (ex. bouton « MA MÉTHODE » + « Toutes les infos en description »).
4. Attends quelques minutes. Tu reçois dans le dossier `exports/` :
   - `…_final.mp4` → **la vidéo prête à publier**
   - `…_sans_animations.mp4` → le montage brut (coupes seulement)
   - `…_animations.mov` → les animations + sous-titres **sur fond transparent**
   - `…_effets_sonores.wav` → les bruitages seuls
   - `…_resume.md` → ce qui a été coupé et ajouté, avec les minutages

## 2. Demander des modifications
Parle normalement, par exemple :
- « Moins de coupes, c'est trop rapide »
- « Plus nerveux, coupe davantage »
- « Remets la phrase sur les hashtags »
- « Change la couleur des titres en orange »
- « Mets les titres en blanc »
- « Sous-titres plus petits »
- « Enlève la to-do liste et mets plutôt des pastilles »
- « Ajoute un zoom quand je dis "le plus important" »
- « Change l'appel à l'action : bouton "COMMENTE REELS" »
- « Refais juste la vidéo finale »

Après chaque correction, Claude te proposera de **retenir ta préférence** pour les prochaines vidéos. Réponds « oui » et ce sera mémorisé.

## 3. Retoucher dans CapCut
1. Importe `…_sans_animations.mp4` sur la piste principale.
2. Ajoute `…_animations.mov` **par-dessus**, à 0:00 (fond transparent : on voit ta vidéo dessous).
3. Ajoute `…_effets_sonores.wav` en piste audio, à 0:00.
Tout est déjà synchronisé. Les zooms, eux, ne sont que dans la version finale : le résumé indique leurs minutages si tu veux les refaire dans CapCut.

## 4. Bon à savoir
- Tout est **gratuit** et fonctionne **sur ton Mac** : tes vidéos ne sont envoyées nulle part.
- La première transcription télécharge un modèle (~1,5 Go), une seule fois.
- Le rendu prend environ 5 à 10 fois la durée de la vidéo (1 min de vidéo ≈ 5 à 10 min).
- Tu peux supprimer le dossier `montage_travail/` une fois la vidéo validée.
- Pour changer ton identité visuelle de façon permanente (couleurs, polices, nom du lower third), dis-le simplement à Claude.
