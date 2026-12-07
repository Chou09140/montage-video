---
name: creation-planning-semaine
description: "Organise la semaine de travail de Maritchu (community manager freelance tourisme et outdoor) - bilan de la semaine passée, point sur ses projets du moment (logiciel, formation, client…), tri de ses tâches en vrac, préparation de ses publications (tournage, montage, carrousels, stories), planning jour par jour validé puis ajouté dans son agenda Google. Utilise ce skill dès qu'elle parle d'organiser sa semaine, de planning, de to-do, de priorités, de « qu'est-ce que je fais cette semaine », de son agenda, ou quand elle arrive le lundi matin avec la tête pleine, même sans nommer le skill. Gère aussi ses deux automatisations (organisation du dimanche 17h40, couleurs de l'agenda le vendredi 16h10) : les voir, les mettre en pause, changer l'heure, les lancer tout de suite (« mets à jour mes couleurs »), les reprogrammer."
---

# Création planning semaine : organiser la semaine de Maritchu

Maritchu est community manager freelance (tourisme, outdoor, montagne). Elle se lance : pas encore de clients, elle
crée son contenu (Reels, carrousels, stories) et va prospecter des gîtes, hébergeurs et prestataires d'activités.
Elle travaille à temps plein, ses horaires changent d'une semaine à l'autre, et ses tâches sont aujourd'hui sur papier
ou dans sa tête. Elle organise sa semaine **le dimanche soir** (une conversation se lance toute seule vers 17h40), sinon le lundi matin.

Le but : qu'elle reparte avec une semaine claire, réaliste et posée dans son agenda Google, sans y passer plus de
15-20 minutes. Une semaine trop remplie la décourage : mieux vaut peu de choses tenues que beaucoup de choses reportées.

Ton : tutoiement, chaleureux, phrases courtes, pas de jargon. Questions à cocher (AskUserQuestion) dès qu'il y a un
choix, la réponse conseillée en premier avec « (Recommandé) ». Une étape à la fois.

## Où sont les choses
- Son rythme de semaine (créé ensemble la première fois) : [rythme.md](rythme.md).
- Ses projets du moment (logiciel, formation, client…) : [projets.md](projets.md).
- Ses semaines passées : `.studio/semaine/AAAA-MM-JJ.md` (date du lundi). C'est la mémoire pour le bilan.
- Son agenda : Google Agenda, via le connecteur Google Calendar (s'il n'est pas chargé : ToolSearch « google calendar »).
- Ses tâches : Google Tasks (l'onglet « Tâches » de son agenda), via le connecteur **Zapier** (app `GoogleTasksCLIAPI`),
  liste **« Ma semaine »** (id `ZjVnZEx5Y1A5elAwY2VPRg`). Le lien direct Claude ↔ Google Agenda ne sait pas créer de tâches.
- Pas de lien avec Notion pour l'organisation de la semaine (son choix du 07/12/2026) : ne lis ni n'écris rien dans
  Notion depuis ce skill. Le bloc « mise à jour de Notion » reste une tâche qu'elle fait elle-même.
- Son profil : `Ma marque/profil.md`.

## Le déroulé (dans cet ordre)

### 0. La toute première fois : créer son rythme
Si `rythme.md` dit encore « pas encore défini », propose-lui un rythme type pour une CM qui se lance, à valider ou
retoucher (questions à cocher). Point de départ à proposer :
- **Dimanche soir (ou lundi matin)** : organisation de la semaine (ce skill) + admin le lundi.
- **Un jour « tournage »** : tourner plusieurs Reels d'un coup (moins de fatigue, une seule mise en beauté / un seul décor).
- **Un créneau « montage et création »** : monter les vidéos, faire carrousels et stories (avec le studio).
- **Des créneaux « prospection »** : contacter des gîtes, hébergeurs, prestataires (2 à 3 créneaux dans la semaine,
  c'est ce qui fera venir les clients : à protéger).
- **Un créneau « formation / veille »** : se former, regarder ce qui marche sur les réseaux.
- **Un créneau « tampon »** le vendredi après-midi : rattraper ce qui a glissé.
- Ses moments perso à protéger (sport, rando, famille…) : demande-les.
Écris ce qu'elle a validé dans `rythme.md`. Les semaines suivantes, ne lui redemande pas : pars de ce rythme.

### 1. Bilan de la semaine passée (2-3 minutes)
Lis le dernier fichier de `.studio/semaine/`, les événements de la semaine passée dans l'agenda et, via Zapier,
les tâches de la liste « Ma semaine » (cochées = faites, `get_tasks_by_list` avec les tâches terminées).
Ne lui redemande pas ce qui est déjà coché : demande-lui seulement pour ce qui ne l'est pas.
**Ce qui n'est pas coché est reporté d'office** (son choix du 07/12/2026) : ces tâches passent en tête de la
semaine suivante, en priorité (dans « Cette semaine, absolument », placées dès lundi ou mardi). Ne lui demande pas
s'il faut les reporter : montre-lui la liste « je reporte ça en priorité » et demande seulement s'il y en a une
qu'elle veut abandonner ou repousser plus tard.
Fais avec elle le point en une question à cocher (plusieurs réponses possibles) : qu'est-ce qui est fait ?
Ce qui n'est pas fait : à reporter cette semaine, à repousser plus tard, ou à abandonner ? Félicite-la pour ce qui est
fait, sans en faire trop. S'il n'y a pas de semaine passée, saute cette étape.

### 1b. Ses projets du moment
Ses semaines ne se ressemblent pas : selon les périodes, elle travaille sur un gros projet (le développement d'un
logiciel, la création d'une formation, un premier client…) en plus de sa routine de contenu. Le planning doit
suivre ses projets, pas l'inverse.
- Lis `projets.md`. La partie « Chaque semaine » est sa base : elle va dans le planning toutes les semaines sans
  le lui redemander (création de contenu le matin, etc.). Pour chaque projet en cours, une question à cocher : « Toujours en cours, même rythme
  (Recommandé) » / « Plus de temps cette semaine » / « En pause cette semaine » / « Terminé ». Demande aussi où elle
  en est (texte libre, une phrase suffit) et quelle est la prochaine étape.
- Puis : « Un nouveau projet démarre ? ». Si oui, pose les questions pour le cadrer, une série à la fois : son nom
  et son but en une phrase (texte libre) ; s'il y a une date limite ; combien de temps par semaine elle veut y
  consacrer (à cocher : une demi-journée, une journée, deux jours, la moitié de la semaine) ; et les premières
  étapes (propose-lui un découpage en étapes concrètes, elle valide ou corrige).
- Si la somme des projets plus sa routine dépasse son temps de la semaine, dis-le-lui gentiment et aide-la à
  choisir ce qui passe en premier (question à cocher), plutôt que de tout entasser.
- Mets `projets.md` à jour (projets terminés : déplacés dans la partie « Terminés », avec la date).
Les projets se placent dans le planning en **gros blocs** (demi-journées de préférence) : un projet de fond
(logiciel, formation) avance mieux avec du temps d'affilée qu'en petits morceaux. La routine de contenu et la
prospection restent dans la semaine, même réduites : ce sont elles qui lui amèneront des clients.

### 2. Vider sa tête
Demande-lui d'écrire en vrac tout ce qu'elle a en tête pour la semaine (texte libre, pas de question à cocher ici) :
tâches, idées, rendez-vous, choses perso qui prennent du temps. Rassure-la : l'ordre et la forme ne comptent pas.
Ajoute ce qui a été reporté au bilan.

### 3. Ses horaires de la semaine
Ils changent chaque semaine : demande-les (question à cocher avec 2-3 propositions + « Autre »), et les rendez-vous
ou absences déjà prévus. Si l'agenda Google est relié, lis d'abord ses événements de la semaine pour ne pas lui
redemander ce qui y est déjà.

### 4. Trier les priorités
Range chaque tâche dans une des trois cases, puis montre-lui le tri et laisse-la déplacer ce qu'elle veut :
- **Cette semaine, absolument** (urgent ou important pour son activité : prospection, rendez-vous, publications prévues).
- **Si j'ai le temps**.
- **Plus tard** (gardé dans le fichier de la semaine pour ne pas l'oublier).
Repère pour trier : ce qui rapproche d'un premier client passe avant le reste. Garde « absolument » à une taille
tenable (environ 60-70 % de son temps : il y a toujours des imprévus).

### 5. Préparer ses publications
Demande-lui ce qu'elle veut publier cette semaine et la suivante (ou préparer à l'avance : ses publications
commencent en mars 2027), Reels, carrousels, stories. Pour chaque publication, prévois les étapes à l'avance :
script → tournage → montage → publication pour un Reel ; création → publication pour un carrousel ou des stories.
Le tournage tombe en début de matinée, le montage au moins un jour avant la publication. Si elle n'a pas d'idées,
propose-lui le skill `calendrier-editorial-maritchu`, sans l'y obliger.

### 6. Le planning jour par jour
Construis la semaine en partant de son rythme, de ses projets du moment, de ses horaires et des priorités.
Le rythme est une base qui se plie aux projets : une semaine chargée en projet peut réduire le montage ou la
formation, jamais tout supprimer.
- Des blocs d'1 h à 3 h, pas de tâches de 15 minutes éparpillées (regroupe les petites dans un bloc « admin »).
- Les tâches qui demandent de l'énergie (tournage, prospection) plutôt le matin.
- Une vraie pause déjeuner, et le créneau tampon du vendredi gardé libre.
- Les événements déjà dans son agenda sont respectés tels quels.
Montre-le-lui **dans la conversation**, un tableau simple par jour (heure · bloc · ce qu'il y a dedans), puis une
question à cocher : « Ça te va ? » → « Oui, ajoute-le à mon agenda (Recommandé) » / « Je veux changer des choses ».
Retouche jusqu'à ce qu'elle dise oui.

### 7. L'ajouter à son agenda Google (seulement après son « oui »)
- Crée un événement par bloc, dans son agenda principal, fuseau Europe/Paris. Titre court qui commence par un emoji
  repère : 🎬 tournage, ✂️ montage/création, 📣 publication, 🤝 prospection, 📚 formation, 🗂️ admin, 🧘 perso, 🛟 tampon,
  🚀 projet (suivi du nom du projet, ex. « 🚀 Logiciel : maquettes »).
  Dans la description : la liste des tâches du bloc.
- Pas d'invités, pas de visio, jamais de modification ni de suppression de ses événements existants.
- Si le connecteur Google Calendar n'est pas relié : dis-lui simplement qu'il faut le relier (une fois, dans les
  réglages des connecteurs de Claude) et donne-lui le planning prêt à recopier en attendant.

### 7b. Ajouter ses tâches dans l'onglet « Tâches » (juste après l'agenda)
Via Zapier (`inspect_zapier_actions` puis `execute_zapier_write_action`, action `task`), une tâche par chose
concrète à faire, dans la liste « Ma semaine » :
- titre court avec le même emoji que le bloc de l'agenda (ex. « ✂️ Carrousel « Pourquoi je me lance » »,
  « 🚀 Site : choisir mes pages ») ;
- échéance (`due`) = le jour du bloc, format AAAA-MM-JJ ;
- notes : le projet · le jour et l'heure du bloc (· une précision utile).
Les tâches pas faites de la semaine passée : ne les recrée pas, **déplace-les** (action `update_task`) : nouvelle
échéance = le jour où elles sont replacées, titre précédé de « ⭐ » (une seule fois), notes complétées par
« Reportée du <date> ». Ne supprime jamais une tâche ; une tâche qu'elle abandonne, demande-lui si tu la coches ou
si elle s'en occupe.
Le compte gratuit de Zapier est limité en actions par mois : reste autour de 15 tâches par semaine (regroupe les
toutes petites). Si Zapier n'est pas relié ou refuse (limite atteinte), dis-le-lui simplement et donne-lui la liste
à recopier.

### 8. Garder la mémoire de la semaine
Écris `.studio/semaine/<date du lundi>.md` : horaires, projets et leur étape de la semaine, priorités (les trois cases), publications prévues, planning
validé. C'est ce fichier qui servira au bilan de la semaine suivante. Termine par une phrase d'encouragement courte
et la question « On fait quoi maintenant ? » (menu du studio).

## Couleurs du vendredi (automatisation « Couleurs de ma semaine », vendredi 16h10 : voir « Mes automatisations » plus bas)
Son choix du 07/12/2026 : le vendredi, l'agenda montre ce qui est fait.
- Lis (Zapier, Google Tasks) les tâches de « Ma semaine » à échéance du lundi au vendredi, cochées ou non.
- Retrouve dans l'agenda Google le moment de chaque tâche (même jour, même emoji, l'heure est dans les notes).
- Colore le moment avec `update_event` (champ `colorId`) : **vert (« 10 ») = toutes ses tâches cochées**,
  **orange (« 6 ») = au moins une pas cochée**.
- Ne change rien d'autre (ni titre, ni heure, ni tâche) ; laisse sans couleur les moments sans tâche (organisation,
  tampon, indisponibilités) et ses propres événements.
- Termine par 3-4 lignes chaleureuses : ce qui est fait, ce qui reste (reporté en priorité dimanche).
Elle peut aussi demander « mets à jour mes couleurs » n'importe quel jour : même chose.

## Mes automatisations

Maritchu a deux automatisations, décrites ici. Un skill ne se lance pas tout seul : ce qui les
déclenche, ce sont des **tâches programmées** (des « réveils »). Cette partie dit ce qu'elles font et comment s'en occuper.
Parle-lui simplement (« ton réveil du vendredi »), sans jargon, en tutoyant ; questions à cocher pour les choix.

### Les deux automatisations

| Nom | Quand | Ce qu'elle fait |
|---|---|---|
| **Organiser ma semaine** | dimanche 17h41 (heure de Paris) | Prépare le bilan (agenda + tâches cochées), reporte en priorité ce qui n'est pas fait (⭐), puis organise la semaine avec elle : tout le déroulé ci-dessus. |
| **Couleurs de ma semaine** | vendredi 16h10 (heure de Paris) | Colore les moments de son agenda Google : vert (`colorId` « 10 ») si toutes leurs tâches sont cochées, orange (« 6 ») sinon, puis lui écrit un petit bilan. Partie « Couleurs du vendredi » de ce skill. |

Elle peut aussi les lancer à la main n'importe quand : « organise ma semaine maintenant », « mets à jour mes couleurs »
→ fais directement le déroulé ou les « Couleurs du vendredi ».

### Ce dont elles ont besoin
- **Google Calendar** (son agenda) et **Zapier** (ses tâches Google Tasks, liste « Ma semaine ») reliés à la conversation.
  Pas de Notion (son choix).
- Les réveils se lancent **dans la conversation où ils ont été créés**, parce que c'est là que ses outils sont reliés
  (les tâches programmées créées depuis Claude n'emportent pas les connecteurs). Si elle les reprogramme, fais-le
  depuis une conversation où `mcp__Google_Calendar__*` et `mcp__Zapier__*` sont disponibles, en mode « cette
  conversation » (sans `create_new_session_on_fire`). Sinon, dis-lui simplement ce qui ne marchera pas.

### S'en occuper (outils de tâches programmées : list_triggers, update_trigger, create_trigger, delete_trigger)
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

### Messages de lancement (à reprendre tels quels si on reprogramme)

**Organiser ma semaine**
> C'est dimanche soir, l'heure d'organiser la semaine de Maritchu qui commence demain (rendez-vous programmé à sa
> demande). Recharge le skill `creation-planning-semaine` (version à jour sur main : `git fetch origin main`, puis
> `.claude/skills/creation-planning-semaine/`, et le dernier fichier de `.studio/semaine/`) et suis-le. Avant qu'elle arrive,
> prépare le terrain sans rien lui demander : son agenda Google de la semaine passée et de celle qui vient, ses
> tâches « Ma semaine » via Zapier (cochées ou non), et un brouillon de planning. Pas de Notion. Puis salue-la
> chaleureusement et commence par le bilan (les tâches non cochées sont reportées d'office en priorité, avec ⭐), ses
> projets, sa liste en vrac, ses publications et ses disponibilités, avant de lui montrer le planning. Rien dans
> l'agenda ni dans les tâches avant son accord. À la fin, enregistre la semaine (commit, pull request vers main
> fusionnée, comme le dit CLAUDE.md).

**Couleurs de ma semaine**
> C'est vendredi après-midi : mets à jour les couleurs de la semaine de Maritchu dans son agenda Google, sans rien
> lui demander (rendez-vous programmé à sa demande). Suis la partie « Couleurs du vendredi » du skill `creation-planning-semaine`
> (version à jour sur main) : lis via Zapier les tâches « Ma semaine » à échéance de lundi à vendredi, retrouve leur
> moment dans l'agenda, colore en vert (colorId "10") si tout est coché, en orange (colorId "6") s'il en reste. Ne
> change rien d'autre. Puis écris-lui 3-4 lignes chaleureuses : ce qui est fait (bravo), ce qui reste (reporté en
> priorité dimanche, rien à faire de son côté).
