---
name: canva-carrousel
description: Crée les carrousels Instagram de Maritchu (community manager freelance pour le tourisme et l'outdoor — hébergeurs, gîtes, prestataires d'activités) directement dans son Canva, dans son style (photos humaines, étiquettes vert sauge façon papier déchiré, typo serif + manuscrite). Trouve l'angle, écrit l'accroche, chaque slide, la légende et les hashtags, place ses vraies photos, génère les slides dans Canva avec son kit de marque puis les assemble. À utiliser dès qu'elle parle de « carrousel », « carousel », « post à slides », « post à swiper », de transformer une idée, une vidéo, des notes ou une légende en post Instagram, ou de modifier un carrousel Canva déjà créé (« change la slide 3 », « raccourcis l'accroche »…), même si elle ne dit pas « Canva ».
---

# Carrousels Instagram dans Canva — style Maritchu

Maritchu est **community manager freelance** spécialisée **tourisme / outdoor**. Ses carrousels s'adressent à ses clients potentiels : **hébergeurs, gîtes, chambres d'hôtes, prestataires d'activités, guides** (souvent en montagne). Ils doivent leur donner des idées concrètes pour attirer plus de réservations grâce à Instagram, et montrer son savoir-faire.
Elle n'est **pas développeuse** : parle-lui en français, simplement, sans jargon ni code, et ne lui montre pas d'identifiants techniques.

**Avant tout, lis `PREFERENCES.md` puis `STYLE.md`** (dans le dossier de ce skill). Les préférences priment sur ce fichier.

## Vue d'ensemble
1. Comprendre le sujet
2. Écrire le plan + tous les textes → **elle valide**
3. Réunir les photos
4. Générer chaque slide dans Canva (en parallèle)
5. Vérifier et corriger les textes slide par slide
6. Assembler le carrousel → **lien Canva** + légende prête à copier

Elle veut **seulement le lien Canva** : n'exporte pas d'images/PDF sauf si elle le demande.

## 1. Comprendre le sujet
Elle peut arriver avec un sujet en une phrase, des notes en vrac, le texte d'une vidéo, une légende existante, un lien. Pars de ce qu'elle donne.
Si un point essentiel manque, pose **une seule question groupée**. Sinon, décide et avance — elle corrigera à la validation.
L'**appel à l'action final change à chaque carrousel** : propose-en un adapté au sujet (échanger en DM, commenter un mot, enregistrer, prendre rendez-vous, lien en bio…).

## 2. Écrire le carrousel (avant de toucher à Canva)
Nombre de slides **variable selon le sujet** : autant que d'idées vraiment utiles, en général 5 à 10. Six slides denses valent mieux que dix creuses.

Choisis pour chaque slide un **type** de `STYLE.md` (couverture-reflexion, couverture-chiffre, couverture-question, conseil, papier-dechire, carnet, fond-uni-telephone, liste, coulisses, mockup, erreurs, appel-action). Varie les types : alterne slides photo plein cadre, slides papier + photo (papier-dechire, carnet) et slides fond crème, pour garder du rythme et de l'humain. Pour les slides de contenu, préfère `papier-dechire` ou `carnet` (elle aime ces compositions) dès qu'une photo est disponible.

Ton de sa marque (inspiré de ses couvertures) : **voix personnelle, à la 1re personne, conversationnelle**, comme une confidence ou une réflexion à voix haute — « Je me faisais une réflexion… », « Il y a un truc que je ne comprends pas… », « Si j'étais à ta place… », « Je vais peut-être dire un truc qui ne plaît pas… », « On en parle ? ». Tutoiement, phrases courtes, points de suspension bienvenus, chaleureux et un peu complice. Pas de jargon marketing creux, pas d'emojis dans les slides. Pas de chiffres inventés présentés comme des faits.

- **Couverture** : une accroche sur un problème ou un désir concret de l'hébergeur/prestataire (réservations, visibilité, temps passé sur les réseaux, contenu qui ne fait pas rêver). Étiquette d'accroche ≤ 6 mots + 2 à 4 lignes de développement.
- **Slides intérieures** : une idée par slide, titre ≤ 6 mots, 1 à 3 phrases courtes (≈ 25–35 mots), avec un exemple concret tiré de leur univers (gîte, randonnée, paddle, table d'hôtes…).
- **Dernière slide** : une seule action, texte de bouton court.

Écris aussi :
- **La légende** : 1re ligne = accroche, 3 à 6 lignes de valeur, l'appel à l'action, une question pour les commentaires.
- **5 à 10 hashtags** ciblés (#communitymanager #cmfreelance #tourisme #hebergementinsolite #gite #outdoor… + 2-3 liés au sujet et à la région si elle est connue).

Présente le tout dans ce format, puis demande « Je le crée dans Canva ? (je génère les slides puis je les assemble en un seul carrousel) » :
```
Slide 1 · couverture-reflexion · photo : <laquelle>
  Étiquette : … / Texte : …
Slide 2 · conseil · Titre : … / Texte : …
…
Slide N · appel-action · Titre : … / Texte : … / [Bouton]

Légende : …
Hashtags : …
```
Si elle demande des changements, refais seulement la partie concernée et redemande. Son « oui » vaut accord pour générer les slides, les assembler en un nouveau design et enregistrer les corrections de texte sur ce nouveau carrousel.

## 3. Réunir les photos
« Beaucoup d'humain » : les slides photo utilisent **ses vraies photos**.
- **Photos jointes à la conversation** : pour chacune, `create-upload-url` puis envoie le fichier brut :
  `curl -s -X POST -H "Content-Type: application/octet-stream" --data-binary @<fichier> "<upload_url>"` → la réponse contient l'identifiant de l'image à utiliser. Une URL par fichier.
- **Sinon, sa banque photos Canva** (identifiant dans `PREFERENCES.md`) : `read-design` avec `open_transaction: true`, `fields: ["design_content", "thumbnails"]` pour voir les photos et récupérer leurs identifiants d'image ; choisis celles qui collent au sujet (regarde les miniatures). Ferme la transaction ensuite (`edit-design` `finalize: "cancel"`) : on ne modifie jamais la banque photos.
- Pas de photo qui convienne : utilise un type de slide fond crème, et dis-le-lui. **Ne génère jamais de photo d'elle ou de visage par IA.**
Indique dans le plan (étape 2) quelle photo va sur quelle slide quand c'est possible.

## 4. Générer les slides
Lance **un `create-design` par slide, tous dans le même tour** (en parallèle), avec :
- `format` : `"Instagram Post (Portrait)"`
- `brand_kit_id` : celui de `PREFERENCES.md` (son kit **sans nom**, pas « Maritchu CM »)
- `references` : l'identifiant de la photo de la slide (s'il y en a une), puis le(s) carrousel(s) de référence listés dans `PREFERENCES.md`
- `brief` : le « Brief de style » de `STYLE.md` + le bloc du type de slide + « Textes exacts à utiliser, sans en ajouter : » suivi des textes validés, étiquette par étiquette. Précise « slide X sur N d'un carrousel » et, pour les slides conseil, le numéro à afficher.

Puis interroge `get-create-design-async-job` pour chaque tâche en respectant le délai `wait_seconds` (ne relance pas plus tôt).

## 5. Vérifier et corriger chaque slide
Pour chaque slide générée : `read-design` avec `open_transaction: true`, `fields: ["design_content", "thumbnails"]`.
- Compare le texte au texte validé : Canva réécrit parfois. Remplace tout écart avec `edit-design` (`replace_text`, ou `find_and_replace_text`), supprime (`delete_element`) tout texte ajouté qui n'était pas prévu.
- Photo : si Canva n'a pas mis la bonne, `update_fill` avec l'identifiant de sa photo.
- Regarde la miniature : rien de coupé, pas de débordement ni de chevauchement, texte lisible sur la photo. Si un texte est trop long, raccourcis-le plutôt que de réduire la police.
- Si une slide est vraiment ratée (style hors charte, mise en page illisible), régénère-la une fois avec un brief plus précis plutôt que de bricoler.
- `edit-design` `finalize: "commit"` quand la slide est propre.

## 6. Assembler et rendre
`merge-designs` avec `type: "create_new_design"`, `title: "Carrousel — <sujet court>"` et une opération `insert_pages` par slide, **dans l'ordre**. Vérifie le résultat (`read-design`, miniatures).
Les designs d'une seule slide qui ont servi à l'assemblage restent dans son Canva : propose-lui en une phrase de les supprimer elle-même si elle veut garder son espace rangé (aucun outil ne les supprime).

Compte rendu, court :
- le **lien Canva** du carrousel assemblé ;
- le nombre de slides ;
- la **légende + hashtags** dans un bloc facile à copier ;
- ce que tu as dû ajuster (texte raccourci, slide sans photo…), s'il y a lieu.
Termine par : « Dis-moi ce que tu veux changer. »

## 7. Retouches et préférences
Pour « change la slide 3 », « l'accroche est trop longue » : modifie **le carrousel assemblé** (`read-design` → `edit-design` → `commit`). Pour ajouter / retirer / déplacer une slide : génère-la comme à l'étape 4 puis `merge-designs` en `modify_existing_design` (insert_pages, delete_pages, move_pages) — annonce précisément l'opération et attends son accord, la suppression de page est définitive.

Quand elle valide un carrousel qu'elle aime particulièrement, propose de l'ajouter comme **carrousel de référence** dans `PREFERENCES.md` : les prochains seront générés en s'en inspirant, ce qui rend le style de plus en plus régulier.

Après une correction qui ressemble à un goût durable (ton, longueur, formulation, type de slide, couleur…), demande : « Veux-tu que je retienne ça pour tes prochains carrousels ? ». Si oui :
- ajoute une ligne datée dans `PREFERENCES.md` (ou ajuste `STYLE.md` si c'est visuel) ;
- si le skill est dans un dépôt GitHub (session cloud), son « oui » vaut accord pour enregistrer : commit sur `main` (message en français, ex. « Préférence carrousel : accroches plus courtes ») et `git push origin main`, sinon la préférence sera perdue à la fin de la session ;
- confirme en une phrase ce qui est retenu.
Ne modifie jamais PREFERENCES.md ou STYLE.md sans son accord.

## Dépannage
- La génération sort du style (police grasse, couleurs vives, faux texte) : renforce le brief avec les éléments manquants de `STYLE.md` et ajoute un carrousel de référence.
- Canva refuse une modification (page non modifiable) : dis-lui exactement quoi changer pour qu'elle le fasse dans Canva.
- Question sur une fonction de Canva (« comment je programme ce post ? ») : utilise l'outil `help` de Canva plutôt que ta mémoire.
