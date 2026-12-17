# Fabriquer ses carrousels et ses stories DANS CANVA (son choix permanent, 17/12/2026 : « Version Canva seulement »)

Maritchu veut que ses carrousels et ses stories soient créés directement dans son Canva, avec les polices et les
couleurs de son kit de marque **« Identité de marque »**. On ne fabrique PLUS d'images avec le moteur du kit
(`fabriquer.py`, `apercus.py`) : tout se fait avec les outils Canva (à charger avec ToolSearch s'ils sont différés).
Ce fichier PASSE AVANT ce que disent `carrousel.md` et `stories.md` sur les propositions, les images et les rendus.

## Son kit de marque
- « Identité de marque » = `kAE4APMlsz4` (c'est le kit que Canva liste sans nom ; l'autre, `kAHcgkhgWKw`, s'appelle
  « Maritchu CM » et n'est PAS le bon). En cas de doute, `list-brand-kits` : si un kit s'appelle « Identité de marque »,
  prends celui-là.
- Ses polices sont DANS ce kit : ne les écris pas dans le brief (Canva les applique). Ne parle plus de Fraunces,
  Open Sans, Caveat pour les carrousels.

## Le déroulé
1. **Ses photos d'abord** (toujours, voir `carrousel.md` étape 0).
2. **Son sujet, les réglages, les textes** : comme dans `carrousel.md` / `stories.md` (étapes 1 et 2, écriture dans
   `reference/ecriture.md`). Écris le plan slide par slide (titre + texte de chaque slide, appel à l'action) et
   fais-le-lui valider DANS LA CONVERSATION avant de créer quoi que ce soit (pas de 3 propositions en images).
3. **Ses photos dans Canva** : pour chaque photo, `create-upload-url` puis
   `curl -sS -X POST -H "Content-Type: application/octet-stream" --data-binary @"<photo>" "<uploadUrl>"` → `mediaId`
   (un lien = un seul envoi). Si l'envoi est bloqué (403 sur www.canva.com : voir plus bas), continue sans.
4. **Création** : `create-design` avec
   - `format` : « Instagram Post (Portrait) » pour un carrousel (4:5), « Instagram Story » pour des stories ;
   - `brand_kit_id` : `kAE4APMlsz4` ;
   - `references` : les `mediaId` de ses photos, dans l'ordre où elles vont (10 au maximum) ;
   - `brief` : « Carrousel Instagram de N slides, une page par slide, textes modifiables, dans mon identité de
     marque », le ton (chaleureux, moderne, aéré, un seul mot mis en valeur par titre), « MARITCHU COMMUNITY MANAGER »
     en haut de chaque slide, puis TOUS les textes exacts slide par slide (et quelle photo va sur quelle slide),
     l'appel à l'action en bouton sur la dernière, et « N'ajoute pas de page vide ».
   Puis `get-create-design-async-job` (respecte le délai d'attente indiqué) jusqu'à « completed ».
5. **Vérifie** : `read-design` (`fields` : `design_content` et `thumbnails`, toutes les pages) : page blanche en trop,
   texte manquant ou coupé, faute, mauvais format. Montre-lui les miniatures et donne-lui le lien (`edit_url`).
6. **Retouches** : elle peut les faire elle-même dans Canva (clic sur le texte), ou te les demander : modifie le
   design avec l'outil d'édition Canva (`edit-design-v2` ou `edit-design`, selon ce qui existe ; montre-lui le
   résultat avant d'enregistrer).
7. **Publier** : « Dans Canva : Partager › Télécharger (PNG), puis dans Instagram : + › Publication › choisis les
   images dans l'ordre. » Elle peut aussi programmer depuis Canva.

## Si ça bloque
- `quota_cooldown` ou autre refus de crédits : ses crédits IA Canva sont épuisés. Dis-le-lui simplement et propose
  (à cocher) : « J'attends que mes crédits reviennent » / « Fais-moi les images avec ton outil cette fois » (alors
  seulement, le moteur du kit en secours, voir `carrousel.md`).
- Outils Canva absents : Canva n'est plus connecté → « Active Canva dans les réglages de Claude (Connecteurs). »
- `CONNECT tunnel failed, response 403` sur www.canva.com (envoi des photos) : dans le studio cloud, vérifier avec
  `get_environment` que `www.canva.com` est autorisé (sinon `update_environment`) ; dans une conversation Claude
  classique, créer le design sans les photos et lui dire de les glisser dans Canva (Importations › Importer).
- Ses carrousels ne sont pas gardés dans son dossier : ils vivent dans son Canva.
