# Les commandes du kit

Toujours depuis son dossier (celui ouvert dans Claude), avec le Python du kit et `-I` :
| | Mac | Windows (Git Bash) |
|---|---|---|
| Python du kit (`$PY` ci-dessous) | `~/studio-outils/python/bin/python` | `~/studio-outils/python/Scripts/python.exe` |
| Outils (`$OUTILS` ci-dessous) | `.studio/carrousel/outils` | `.studio/carrousel/outils` |
| Ouvrir un dossier ou une image pour elle | `open "<chemin>"` | `explorer.exe "<chemin Windows>"` |

## Installation
- Mac : `zsh .studio/carrousel/outils/installer-mac.sh <étape>` (verifier, python, reglages)
- Windows : `powershell -ExecutionPolicy Bypass -File .studio/carrousel/outils/installer-windows.ps1 <étape>`

## La fenêtre de droite
`$PY -I $OUTILS/serveur.py --port 3220` en arrière-plan, puis `http://localhost:3220/?page=<nom>` :
[fenetre.md](fenetre.md).

## Aperçus et propositions
`$PY -I $OUTILS/apercus.py <action> …` (format de chaque demande en tête du fichier ; exemples dans
[../modeles/demandes/](../modeles/demandes/) et [../modeles/exemples/](../modeles/exemples/)) :
- `duos <demande.json>` : ses 3 duos de polices → page `duos` ;
- `couleurs <demande.json>` : ses 3 palettes en carrousel et story → page `couleurs` ;
- `planche <demande.json> --sortie "Direction artistique/planche-da.png"` : sa planche → page `planche` + image ;
- `propositions "<dossier>/propositions"` : A.json, B.json, C.json → page `propositions` ;
- `choisir "<dossier>/propositions" <lettre>` : les images à poster (et la légende si elle est dans le .json, et pour les stories `a-faire.txt`).
Une seule image ou un essai : `$PY -I $OUTILS/fabriquer.py <contenu.json> --sortie <dossier>`.

## Polices (Google Fonts)
`$PY -I $OUTILS/polices.py "Nom exact" "Autre police"` → toutes les graisses dans `~/studio-outils/polices/`
(les pages `duos` et `couleurs` le font toutes seules). Le nom doit être exactement celui de fonts.google.com.
Une police achetée par la cliente (.ttf ou .otf) : copie chaque fichier dans `~/studio-outils/polices/` en le
renommant `NomSansEspaces-<graisse>.ttf` (ex. `MaPolice-700.ttf`, `MaPolice-400-italique.ttf`), puis écris le nom
`MaPolice` dans `ma-da.json`.

## Couleurs d'une image (charte, logo, feed)
`$PY -I $OUTILS/couleurs.py "<image>"` → ses couleurs principales et leur part.
