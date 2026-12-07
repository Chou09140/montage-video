# Envoyer ses images dans son Canva (à chaque carrousel et chaque set de stories)

Maritchu veut retrouver ses visuels dans Canva pour les télécharger elle-même. **À faire à chaque fois**, juste après
`choisir` (les images à poster sont prêtes), sans lui redemander : c'est son choix permanent (décidé le 02/12/2026).

## Comment
1. Pour CHAQUE image (`slide-01.png`… ou `story-01.png`…), dans l'ordre :
   - outil Canva `create-upload-url` (si l'outil est différé : le charger avec ToolSearch « select:mcp__Canva__create-upload-url ») ;
   - puis envoyer le fichier tel quel (un lien = un seul envoi, il expire vite : en redemander un s'il a servi ou échoué) :
     `curl -sS -X POST -H "Content-Type: application/octet-stream" --data-binary @"<image>" "<uploadUrl>"`
     → réponse `{"mediaId": "M…"}` = c'est dans son Canva.
   On peut demander les 7 liens d'un coup (appels en parallèle), puis tout envoyer dans une seule commande.
2. Les images arrivent dans **Canva › Projets › Importations** (« Uploads »), les plus récentes en premier.
   Ranger dans un dossier Canva ne marche pas (Canva refuse le déplacement) : ne pas réessayer.
3. Lui dire, en une phrase : « Tes 7 slides sont aussi dans ton Canva : Projets › Importations, les plus récentes en
   haut. Clique sur une image, puis sur les trois petits points › Télécharger. »

## En plus : une version MODIFIABLE dans Canva (son choix permanent, 06/12/2026 : « les deux »)
Après l'envoi des images, demande à Canva de recréer le carrousel en design modifiable (textes qu'elle peut changer
elle-même) :
- outil `create-design` (charger avec ToolSearch si différé), `format` : « Instagram Post (Portrait) » (4:5) pour un
  carrousel, « Instagram Story » pour des stories ; `brand_kit_id` : `kAHcgkhgWKw` (son kit « Maritchu CM ») ;
  `references` : les mediaId des images envoyées, dans l'ordre (10 au maximum) ;
  `brief` : « à reproduire le plus fidèlement possible, une page par image, dans l'ordre, textes modifiables », ses
  couleurs (codes), ses polices (titres, textes, mot manuscrit), puis TOUS les textes exacts slide par slide, et
  « N'ajoute pas de page vide ».
- puis `get-create-design-async-job` (attendre le délai indiqué entre deux appels) jusqu'à « completed ».
- Regarde le résultat (`read-design` avec `thumbnails`, sans ouvrir de transaction) : page blanche en trop, texte
  manquant, mauvais format. Dis-lui honnêtement en une phrase ce qui diffère.
- Donne-lui le lien (`edit_url`) : « Ta version modifiable est aussi dans ton Canva : [lien]. C'est Canva qui l'a
  recréée, elle peut être un peu différente de tes images (police, placement) : retouche-la à ta main. »
- **Ne jamais sauter la version modifiable** : si l'envoi des images a échoué (réseau, 403…), crée-la quand même
  avec `create-design` SANS `references` (le brief complet avec tous les textes suffit), et dis-lui de glisser ses
  photos dans le design Canva si besoin.
- Le rendu n'est jamais identique (c'est l'IA de Canva qui recrée) : les IMAGES restent la version de référence.
- Ça utilise ses crédits IA Canva. Si la réponse est `quota_cooldown` (ou un autre refus de crédits) : ne réessaie pas,
  dis-lui « Tes crédits IA Canva sont épuisés pour le moment : tu as tes images, et je ferai la version modifiable la
  prochaine fois », et continue.

## Si ça bloque
- `CONNECT tunnel failed, response 403` sur www.canva.com : le réseau du studio ne l'autorise plus. Vérifier avec
  `get_environment` que `www.canva.com` est dans les hôtes autorisés de l'environnement « montage-video » ; sinon le
  rajouter avec `update_environment` (elle valide dans une fenêtre).
- Les outils Canva n'existent pas dans la conversation : Canva n'est plus connecté. Lui dire : « Reconnecte Canva dans
  les réglages de Claude (Connecteurs) », et lui envoyer quand même les images dans la conversation.
- Dans tous les cas, ses images restent aussi rangées dans son dossier (Carrousels/ ou Stories/) : rien n'est perdu.
