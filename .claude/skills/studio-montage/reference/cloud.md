# Le studio dans le cloud (claude.ai/code)

Son Mac (MacBook Pro 2015, macOS 12) ne peut pas installer l'app Claude : son studio tourne dans une session
Claude Code dans le cloud (environnement « montage-video »), depuis son navigateur ou l'app Claude sur son téléphone.
`.studio/progression.json` contient alors `"ordinateur": "cloud"`.

## Ce qui change par rapport au Mac et à Windows
| Sujet | Dans le cloud |
|---|---|
| Installation | Automatique au début de chaque session (script de l'environnement). Vérifier : `bash .studio/moteur/outils/installer-linux.sh verifier` ; s'il manque quelque chose : `… installer-linux.sh tout` (2 à 10 min, en arrière-plan). |
| Python du studio (`$PY`) | `~/studio-outils/python/bin/python` |
| Outils (`$OUTILS`) | `~/studio-outils/moteur/outils` (toujours celui-là, jamais `.studio/moteur/outils` qui n'a pas ses modules) |
| ffmpeg / ffprobe | `ffmpeg`, `ffprobe` (déjà sur la machine) |
| Bruitages | Refaits automatiquement depuis `Montage/3. Bruitages/` par le script de l'environnement ; sinon la commande dans le skill `mon-style`. |
| Panneau de droite / page d'aperçus | N'existe pas. Images : `$PY -I $OUTILS/apercus.py png <type> <demande.json> --sortie <image.png>`. Aperçus qui bougent (styles, animations) : `$PY -I $OUTILS/apercus.py mp4 styles <demande.json> --sortie <video.mp4>` (3 ou 4 variantes côte à côte, environ 2 min). Envoyer ensuite le fichier dans la conversation (SendUserFile, display « render »). Toujours regarder soi-même avant (planche d'images avec ffmpeg). |
| Éditeur de montage | Pas d'éditeur visuel : elle demande ses retouches dans la conversation. Avant le rendu final, lui envoyer `images/planche.jpg` (composer.py --images). |
| Retouches : aperçu rapide (son choix du 10/12/2026) | Tant qu'elle n'a pas validé, rendre en **aperçu** : `composer.py … --rendu "Montage/En cours/<nom>/apercu.mp4" --apercu` (540 × 960, environ 2 fois plus rapide) et le lui envoyer en disant que c'est une version rapide. La **belle version** (`--rendu "Montage/Vidéos finies/…"` sans `--apercu`) seulement quand elle dit que c'est bon. |
| Vitesse (à savoir) | La machine cloud a 4 processeurs sans carte graphique : Whisper met environ 1 à 2 min par minute de voix, le rendu environ 5 images par seconde (≈ 6 min pour 1 min de vidéo). L'écoute de la vidéo n'est faite qu'une fois : `derush.py --script` réutilise celle de `--sans-montage` (même vidéo, même dossier) ; ne pas effacer `mots_source.json` ni `mots_source.cle.json` entre les deux. Annoncer les durées d'attente et donner des nouvelles. Conseiller de filmer en 1080p (pas en 4K). |
| Fichiers reçus | Ce qu'elle joint arrive dans `/root/.claude/uploads/…` : le COPIER au bon endroit du studio (jamais le déplacer). |
| Vidéos finies | Les envoyer dans la conversation (SendUserFile, display « attach » si lourdes) : elle les télécharge depuis l'app. |
| Sauvegarde | La machine est temporaire : après chaque étape importante, commit + push sur la branche de la session et sur `main` (elle a donné son accord le 07/12/2026 pour que le studio vive dans la version principale). Les vidéos brutes lourdes : demander avant de les mettre sur GitHub. |
| Réseau | Sites déjà autorisés : Hugging Face, PyTorch (download.pytorch.org, download-r2.pytorch.org), dl.fbaipublicfiles.com, npm, PyPI, GitHub, Google Fonts. Le site de Remotion (remotion.media) est bloqué : le navigateur du moteur vient de Playwright (/opt/pw-browsers), branché par `installer-linux.sh navigateur`. |
