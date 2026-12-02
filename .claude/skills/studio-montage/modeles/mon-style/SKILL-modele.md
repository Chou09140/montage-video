---
name: mon-style
description: Le style de montage de [PRÉNOM] ([MARQUE]) pour ses Reels Instagram et TikTok. À charger avant tout montage, habillage ou rendu vidéo dans ce studio, et avant d'écrire un effets.json.
---

# Le style de [PRÉNOM]

Priorité : [ce qui compte le plus pour elle, avec ses mots — ex. « que ça fasse pro et doux, jamais criard »].
Les réglages lus par le moteur sont dans [style.json](style.json). Ce fichier explique le pourquoi.

## Règle d'or : doser selon le contenu
[Son dosage : ex. « 3 ou 4 types d'animation au maximum par Reel, une seule transition voyante, de la respiration
entre deux animations »]. On choisit pour chaque vidéo ce que le contenu demande (un tuto chiffré : chiffre +
checklist ; une confidence : un titre et c'est tout). Avant chaque montage, elle coche ses envies dans le
questionnaire de la vidéo : ne jamais monter sans.

## Sa DA (planche : Direction artistique/planche-da.png)
- Couleurs : [nom + code + rôle de chaque couleur, et les proportions].
- Polices : [titre], [texte], [accent].
- Signature des titres : [ex. un mot en italique, le point final dans la couleur d'accent].
- Mots toujours surlignés : [ex. le nom de sa marque, ou aucun].

## Ce qu'elle aime (inspirations : Ma marque/inspirations.md)
- [ex. sous-titres petits et propres, un mot fort par phrase]
- [ex. des slides blanches sur les phrases fortes]

## Ce qu'elle n'aime pas
- [ex. les émojis partout, les zooms qui donnent le mal de mer, les couleurs flashy]

## Activé (à doser selon le contenu)
- Sous-titres : [forme, mot fort, mot actif, taille].
- Accroche : [ex. le résultat d'abord + la phrase choc en gros].
- Animations : [la liste de celles qu'elle a cochées, et quand les utiliser].
- Caméra : [recadrage à chaque coupe, avancée lente…].
- Coupes : [serrées / naturelles].
- Bruitages : [sa famille de sons, discrets] ou désactivés.
- Fin : [son appel à l'action : ex. « Commente SOMMEIL », mot surligné + carte].

## Désactivé (seulement si elle le demande pour une vidéo)
- [ex. zooms, grain, musique de fond…]

Pour activer un effet désactivé sur une seule vidéo, le mettre dans le `effets.json` de cette vidéo (clé `"style"`)
plutôt que de changer ce skill. Si elle change d'avis pour toutes ses vidéos : modifier ce skill ET style.json.
