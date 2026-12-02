# Sortir des extraits d'une vidéo longue (live, YouTube, podcast filmé)

1. Elle dépose la vidéo longue dans `Montage/1. Vidéos brutes/`. Si c'est un live Instagram ou une vidéo YouTube À ELLE, elle la
   télécharge depuis son compte (Instagram : Paramètres › Votre activité › Télécharger vos informations ; YouTube
   Studio : Contenu › ⋮ › Télécharger). Jamais la vidéo de quelqu'un d'autre.
2. Transcription seule : `derush.py "Montage/1. Vidéos brutes/<vidéo>" --travail "Montage/En cours/<nom>-long" --sans-montage`
   (en arrière-plan ; compter environ un tiers de la durée de la vidéo).
3. Lis toute la transcription et repère 3 à 6 passages qui tiennent seuls, de 30 à 75 secondes, chacun avec :
   une accroche forte dans les premières secondes, une idée claire, et si possible une fin nette.
   Pour une entrepreneuse : privilégie ceux qui mènent à son offre (profil).
4. Propose-les (question à cocher, plusieurs choix) : pour chaque extrait, un titre, le moment (« 12:40 → 13:35 ») et
   pourquoi il marche. « Autre » : elle peut demander un passage précis.
5. Pour chaque extrait choisi : copie le passage en vidéo séparée, sans toucher à l'original, avec une petite marge :
   `$FF -ss <début-1> -to <fin+1> -i "Montage/1. Vidéos brutes/<vidéo>" -c:v libx264 -crf 16 -c:a aac -b:a 256k "Montage/1. Vidéos brutes/<nom>-extrait-1.mp4"`
   Une vidéo horizontale est recadrée au centre en vertical par le dérush : préviens-la si elle n'est pas au centre
   de l'image (on peut alors garder une slide ou une carte pour l'habillage).
6. Monte chaque extrait avec [plusieurs-videos.md](plusieurs-videos.md) (accroche soignée : c'est ce qui fait
   qu'un extrait marche). Son appel à l'action peut changer d'un extrait à l'autre.
