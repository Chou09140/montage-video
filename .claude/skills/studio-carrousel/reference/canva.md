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

## Si ça bloque
- `CONNECT tunnel failed, response 403` sur www.canva.com : le réseau du studio ne l'autorise plus. Vérifier avec
  `get_environment` que `www.canva.com` est dans les hôtes autorisés de l'environnement « montage-video » ; sinon le
  rajouter avec `update_environment` (elle valide dans une fenêtre).
- Les outils Canva n'existent pas dans la conversation : Canva n'est plus connecté. Lui dire : « Reconnecte Canva dans
  les réglages de Claude (Connecteurs) », et lui envoyer quand même les images dans la conversation.
- Dans tous les cas, ses images restent aussi rangées dans son dossier (Carrousels/ ou Stories/) : rien n'est perdu.
