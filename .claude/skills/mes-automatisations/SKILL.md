---
name: mes-automatisations
description: Les automatisations de la semaine de Maritchu - « Organiser ma semaine » (dimanche 17h40) et « Couleurs de ma semaine » (vendredi 16h10, agenda Google coloré selon ses tâches cochées). Utilise ce skill dès qu'elle parle de ses automatisations, de ses rappels ou rendez-vous automatiques, veut les voir, les mettre en pause (vacances), les relancer, changer leur jour ou leur heure, les lancer tout de suite (« mets à jour mes couleurs », « organise ma semaine maintenant »), ou si elles ne se sont pas lancées.
---

# Mes automatisations

Maritchu a deux automatisations, autour de son skill `ma-semaine`. Un skill ne se lance pas tout seul : ce qui les
déclenche, ce sont des **tâches programmées** (des « réveils »). Ce skill dit ce qu'elles font et comment s'en occuper.
Parle-lui simplement (« ton réveil du vendredi »), sans jargon, en tutoyant ; questions à cocher pour les choix.

## Les deux automatisations

| Nom | Quand | Ce qu'elle fait |
|---|---|---|
| **Organiser ma semaine** | dimanche 17h41 (heure de Paris) | Prépare le bilan (agenda + tâches cochées), reporte en priorité ce qui n'est pas fait (⭐), puis organise la semaine avec elle : skill `ma-semaine`, en entier. |
| **Couleurs de ma semaine** | vendredi 16h10 (heure de Paris) | Colore les moments de son agenda Google : vert (`colorId` « 10 ») si toutes leurs tâches sont cochées, orange (« 6 ») sinon, puis lui écrit un petit bilan. Partie « Couleurs du vendredi » du skill `ma-semaine`. |

Elle peut aussi les lancer à la main n'importe quand : « organise ma semaine maintenant », « mets à jour mes couleurs »
→ fais directement ce que décrit `ma-semaine`.

## Ce dont elles ont besoin
- **Google Calendar** (son agenda) et **Zapier** (ses tâches Google Tasks, liste « Ma semaine ») reliés à la conversation.
  Pas de Notion (son choix).
- Les réveils se lancent **dans la conversation où ils ont été créés**, parce que c'est là que ses outils sont reliés
  (les tâches programmées créées depuis Claude n'emportent pas les connecteurs). Si elle les reprogramme, fais-le
  depuis une conversation où `mcp__Google_Calendar__*` et `mcp__Zapier__*` sont disponibles, en mode « cette
  conversation » (sans `create_new_session_on_fire`). Sinon, dis-lui simplement ce qui ne marchera pas.

## S'en occuper (outils de tâches programmées : list_triggers, update_trigger, create_trigger, delete_trigger)
- **Voir où elles en sont** : `list_triggers`, puis dis-lui en clair : actif ou en pause, prochain lancement, dernier
  lancement réussi ou non. N'emploie pas les mots « trigger », « cron » ou « routine » : dis « réveil » ou
  « automatisation ».
- **Pause** (vacances…) : `update_trigger` avec `enabled: false` ; pour reprendre, `enabled: true`. Demande-lui
  jusqu'à quand, et propose de programmer la reprise (`send_later`) pour qu'elle n'ait pas à y penser.
- **Changer le jour ou l'heure** : `update_trigger` avec un nouveau `cron_expression` en
  `CRON_TZ=Europe/Paris minute heure * * jour` (0 = dimanche, 5 = vendredi). Évite l'heure pile (xxh00, xxh30) :
  décale de quelques minutes avant, et dis-lui l'heure exacte.
- **Reprogrammer si l'une a disparu** : `create_trigger` avec le nom ci-dessus, `initiation: human_request`, et le
  message de lancement ci-dessous.
- **Supprimer** : seulement si elle le demande clairement, après confirmation (préfère la pause).
Après chaque changement, mets à jour le tableau ci-dessus et enregistre (commit, pull request vers main fusionnée,
comme le dit CLAUDE.md).

## Messages de lancement (à reprendre tels quels si on reprogramme)

**Organiser ma semaine**
> C'est dimanche soir, l'heure d'organiser la semaine de Maritchu qui commence demain (rendez-vous programmé à sa
> demande). Recharge le skill `ma-semaine` (version à jour sur main : `git fetch origin main`, puis
> `.claude/skills/ma-semaine/`, et le dernier fichier de `.studio/semaine/`) et suis-le. Avant qu'elle arrive,
> prépare le terrain sans rien lui demander : son agenda Google de la semaine passée et de celle qui vient, ses
> tâches « Ma semaine » via Zapier (cochées ou non), et un brouillon de planning. Pas de Notion. Puis salue-la
> chaleureusement et commence par le bilan (les tâches non cochées sont reportées d'office en priorité, avec ⭐), ses
> projets, sa liste en vrac, ses publications et ses disponibilités, avant de lui montrer le planning. Rien dans
> l'agenda ni dans les tâches avant son accord. À la fin, enregistre la semaine (commit, pull request vers main
> fusionnée, comme le dit CLAUDE.md).

**Couleurs de ma semaine**
> C'est vendredi après-midi : mets à jour les couleurs de la semaine de Maritchu dans son agenda Google, sans rien
> lui demander (rendez-vous programmé à sa demande). Suis la partie « Couleurs du vendredi » du skill `ma-semaine`
> (version à jour sur main) : lis via Zapier les tâches « Ma semaine » à échéance de lundi à vendredi, retrouve leur
> moment dans l'agenda, colore en vert (colorId "10") si tout est coché, en orange (colorId "6") s'il en reste. Ne
> change rien d'autre. Puis écris-lui 3-4 lignes chaleureuses : ce qui est fait (bravo), ce qui reste (reporté en
> priorité dimanche, rien à faire de son côté).
