# Assets du deck : DA riso 2 encres

Encres : noir #231F20, orange #EE7000, surimprimés (multiplication). Papier #F3F1EC. Tampon : rouge #DA4729.
Référence : `~/vita-build/trailer-tests/thug2-tour/da/bible-details.md` (§2, §3, §6).
Aucun asset extrait du jeu (ni police, ni rendu de pro, ni logo). Les captures sont celles du port Vita (`../../selection/`).

## Textures (script `tools/textures.py`)

| Fichier | Rôle | Dimensions | Provenance |
|---|---|---|---|
| papier.png | fond de slide, papier fibré, grain très bas (±1 %) | 2560×1600 | script ; fibres = texture CC0 de `bible/cartes/tools/_tex/paper_fibre.npy` |
| bord_dechire_haut.png | bord noir déchiré en haut de slide, transparent ailleurs | 2560×150 | script (recette « bord de vitre » de `carte.py`) |
| bord_dechire_bas.png | idem pour le bas (autre tirage) | 2560×150 | script |
| bande_orange_1.png | bande pleine largeur, +3,5°, usée | 2560×560 | script ; usure = masques L/M/F de `_tex/` (CC0/PD) |
| bande_orange_2.png | bande pleine largeur, −4°, usée | 2560×560 | script |
| bande_orange_3.png | bande courte à bouts déchirés, −2,5° (derrière un titre) | 1463×297 | script |
| tampon_vide.png | autocollant sans texte, incliné de 13° | 1086×636 | script |
| tampon_vide_0deg.png | le même à plat : tourner `div` + texte ensemble en CSS (`rotate(-13deg)`) | 1106×600 | script |

Tampon : ellipse blanche de rapport 0,54, anneau rouge (4,5 % du petit axe), filet intérieur noir (2,2 %), sans ombre. Zone de texte utile : environ 70 % × 55 % de l'ellipse, centrée.

## Captures du port (script `tools/captures.py`)

Trois versions par capture : `brut_` (×2 ou ×3 au plus proche voisin, pixels nets, à afficher avec `image-rendering: pixelated` si on réduit), `riso_` (3 niveaux, 1920 px de large), `colle_` (capture collée : marge blanche, rotation de 1 à 2,6°, deux bouts de scotch translucides, fond transparent, sans ombre).

| Nom | Source | brut | riso | Recommandation |
|---|---|---|---|---|
| skater_blocs | 2026-08-04T15h02_050 | 1920×1088 | 1920×1088 | **colle** ou brut. En riso, le fond bleu nuit passe en aplat orange et le skater devient une silhouette papier : la tête en blocs ne se lit plus. |
| logo_envers | 2026-08-04T16h42_053 | 1920×1088 | 1920×1088 | brut ou colle pour la blague du logo à l'envers. Le riso reste lisible (bleu nuit en orange) et marche comme fond. |
| atlas_glyphes | 2026-08-05T07h57_058 | 1536×1536 | 1920×1920 | riso très graphique, bon en plein cadre ; brut pour l'explication |
| menu_glyphes | 2026-08-05T08h59_072 | 1920×1088 | 1920×1088 | riso : les glyphes cassés restent visibles |
| create_options | 2026-08-05T10h45_083 | 1920×1088 | 1920×1088 | riso : le menu est lisible |
| maison_sans_texture | 2026-08-05T14h09_008 | 1920×1088 | 1920×1088 | riso : ciel orange, textures manquantes en noir, garde le sens |
| skater_tpose | 2026-08-05T20h27_014 | 960×1440 | 1080×1620 | en plein cadre, c'est une silhouette sur aplat orange. Préférer **riso_skater_tpose_detoure.png** (1370×1295 : t-shirt orange, jean noir, liseré). |
| gameplay_grind | 2026-08-05T22h17_027 | 1920×1088 | 1920×1088 | **brut/colle** pour montrer le jeu. En riso, le skater se perd dans le gravier ; à réserver à un fond d'ambiance. |
| texture_damier | 2026-08-06T08h59_039 | 1536×768 | 1920×960 | les deux fonctionnent (le damier devient orange et papier) |
| gameplay_pont | 2026-08-06T22h20_047 | 1920×1088 | 1920×1088 | brut/colle pour le gameplay ; le riso marche comme fond |

`colle_*` : entre 1686 et 1774 px de large (1230×1779 pour skater_tpose), voir `planche_assets.jpg`.

Seuils : 22 % de noir et 36 % d'orange par centiles pour les captures « continues ». Pour les captures à grands aplats (fond bleu nuit #000026/#000040), les seuils sont absolus et la luminance mélange le max RGB, sinon le fond uni tombe pile sur un seuil et grésille. Réglages par image dans le dict `CFG` de `captures.py`.

## Illustrations originales (Codex, puis `tools/illus.py`)

| Fichier | Rôle | Dimensions | Provenance |
|---|---|---|---|
| illu_main_console.png | couverture : main + console portable générique, sans marque. L'écran est un aplat orange uni où l'on peut poser une capture. | 2196×1357 | Codex (`tools/gen/main_console.png`), détouré puis riso |
| illu_skater.png | skater original en kickflip | 1300×1605 | Codex (`tools/gen/skater.png`) → riso |
| illu_cables_laptop.png | slide toolchain : câbles + laptop | 2200×1478 | Codex (`tools/gen/cables_laptop.png`) → riso |
| gen_*_detoure.png | les mêmes détourés en couleur, avant riso (contrôle) | ~1000–1500 px | Codex → détourage chroma |

Les bords bas et droit de `illu_main_console.png` sont coupés net (la main entre par le bord du cadre, comme dans Adio) : il faut les caler sur le bord de la slide.

## Planche

`planche_assets.jpg` (2520×2672) : toutes les vignettes sur fond gris.

## Regénérer

```sh
cd /Users/louis/Documents/meetup-thug-talk/deck/tools
./gen_codex.sh          # optionnel : regénère les 3 images Codex (fond chroma vert) dans tools/gen/
python3 textures.py     # papier, bords, bandes, tampons
python3 captures.py     # brut_/riso_/colle_ depuis ../../selection/
python3 illus.py        # détourage + riso des images Codex
python3 optimise.py     # palette 128 couleurs pour les visuels riso (poids ÷2 à ÷8)
python3 planche.py      # planche_assets.jpg
```

Dépendances : Python 3, numpy, opencv-python, Pillow. Textures d'usure et de papier lues (sans les modifier) dans `~/vita-build/trailer-tests/thug2-tour/bible/cartes/tools/_tex/`.
