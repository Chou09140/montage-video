# Monter une vidéo : le circuit complet

RÈGLE : chaque vidéo se livre DANS son éditeur (ouvert à droite), pas seulement en fichier.
Avant de commencer : charge son skill `mon-style`, relis `Ma marque/profil.md` et `Ma marque/inspirations.md`.
Commandes : [reference/outils.md](reference/outils.md). Format et animations : [reference/effets.md](reference/effets.md).

## 1. Ranger
- Elle t'a envoyé sa vidéo (glissée dans la conversation, ou déposée) : copie-la dans `Montage/1. Vidéos brutes/`
  ([reference/fichiers.md](reference/fichiers.md) ; vidéo venant de l'app Photos : voir la partie dédiée).
  Nom de travail : simple, sans espace ni accent (ex. `posture-sommeil`). Dossier : `Montage/En cours/<nom>/`.

## 2. Écouter : transcription
`derush.py "Montage/1. Vidéos brutes/<vidéo>" --travail "Montage/En cours/<nom>" --sans-montage` (en arrière-plan si la vidéo dépasse 1 minute ;
dis-lui « Je t'écoute, j'écris tout ce que tu dis… »). Lis `transcription.txt` en entier.

## 3. Résumé + questionnaire (TOUJOURS, même pour une vidéo simple)
Envoie un résumé court : durée, sujet en une phrase, prises ratées ou répétées repérées, moments forts.
Puis une série à cocher (4 questions max, « Autre » toujours possible) :
1. « Quelles animations pour CETTE vidéo ? » (plusieurs choix) : les 3 ou 4 animations de SON style les plus
   adaptées, chacune avec le moment où elle tomberait (ex. « Checklist sur "les 3 postures" », « Slide titre sur
   "et là tout a changé" »), la recommandée en premier.
2. « Quelque chose à ajouter ? » (plusieurs choix) : des captures d'écran (elle les dépose dans `Montage/En cours/<nom>/`) /
   un chiffre ou un résultat à montrer / une slide sur une phrase choc / rien de plus.
3. « Ton appel à l'action ? » : celui repéré dans sa vidéo ou celui de son profil (Recommandé) / pas d'appel à
   l'action / un autre mot.
4. « Le rythme ? » : mon style habituel (Recommandé) / plus dynamique / plus sobre.
Elle n'a pas de script et parle librement ? Normal : c'est toi qui écris ce qu'on garde (étape 4).

## 4. Dérush (sans lui montrer la liste des coupes)
- Écris `Montage/En cours/<nom>/script.txt` = ce qu'elle dit, mot pour mot, SANS les prises ratées, les répétitions
  (garder la DERNIÈRE prise d'une phrase répétée), les faux départs, les « euh » et les phrases inutiles.
  Si elle a donné son script, pars de son script.
- `derush.py "Montage/1. Vidéos brutes/<vidéo>" --script "Montage/En cours/<nom>/script.txt" --travail "Montage/En cours/<nom>" --pause <coupes.pauseMax>`.
- Lis `rapport_derush.md` toi-même (vérifications des raccords et retranscription). S'il signale un mot touché ou une
  reprise non coupée, corrige (script, puis relance).
- Ne lui montre PAS la liste des coupes : enchaîne directement sur l'habillage. Elle découvrira la vidéo montée dans
  son éditeur ; si elle veut garder ou couper un passage, ce sera une retouche (outil Couper de l'éditeur, ou elle te
  le demande).

## 5. L'habillage : effets.json
Écris `Montage/En cours/<nom>/effets.json` ([reference/effets.md](reference/effets.md)) :
- `video` : `"derush.mov"`, `duree` : la durée de derush.mov (les raccords pour le recadrage sont ajoutés tout seuls).
- `texte` : ce qui est dit dans derush.mov, mot pour mot ; `[mot]` = mot fort (1 par phrase environ), `_mot_` =
  surligné (1 ou 2 mots clés + le mot de l'appel à l'action). Les sous-titres se calent seuls sur sa voix.
- Les animations qu'elle a cochées, calées sur les mots (`"@mot"`), avec de la respiration entre elles.
  Règle d'or : 3 ou 4 types au maximum.
- Rythme « plus dynamique » / « plus sobre » : clé `style` de l'effets.json (pour cette vidéo seulement).
- `legende` : une légende Instagram dans SA voix (son profil), avec son appel à l'action, 3 à 5 hashtags utiles.

## 6. Contrôle visuel (OBLIGATOIRE)
`composer.py "Montage/En cours/<nom>/effets.json" --images` → regarde `images/planche.jpg` : textes coupés, chevauchements,
sous-titres dans les zones cachées par Instagram (bas, côté droit), fautes, couleurs. Corrige et refais jusqu'à ce
que ce soit propre. Ne montre rien de bancal.

## 7. Livraison dans l'éditeur
Lance ou recharge l'éditeur sur `?projet=<nom>` ([reference/editeur.md](reference/editeur.md)). Dis-lui en 2 ou
3 phrases : « Ta vidéo est montée et elle t'attend dans ton éditeur, à droite (j'ai retiré les blancs et les prises
ratées : 51 s → 14 s). Regarde-la avec le bouton lecture. Tu peux tout ajuster toi-même, ou me dire ce que tu veux
changer. Quand elle te plaît, clique sur Exporter. »
Si elle préfère que tu exportes : `composer.py … --rendu "Montage/Vidéos finies/<AAAA-MM-JJ>-<nom>.mp4"` (en arrière-plan).

## 8. Vérifier l'export
1080 × 1920, 30 i/s, durée du son = durée de l'image (écart ≤ 0,04 s), son autour de −16 LUFS. Regarde 2 ou 3 images
de l'export. Dis-lui où est la vidéo et ouvre le dossier `Montage/Vidéos finies`. Rappelle la légende (onglet Publier).
