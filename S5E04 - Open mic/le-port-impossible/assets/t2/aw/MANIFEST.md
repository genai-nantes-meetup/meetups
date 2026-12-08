# THAW sur PS Vita : captures réelles

Toutes les images de ce dossier viennent de la vraie PS Vita (app de test `THAW00001`). Aucune ne vient de xemu.

## Captures filmées au téléphone (gameplay, 9 octobre 2026)

Source : la vidéo iPhone `~/Downloads/IMG_1111.MOV` (filmée par Louis, Vita en main, pour le montage Reddit « boot de chaque jeu »). L'original a été supprimé depuis. Il en reste l'extrait de 10 s `~/vita-build/trailer-tests/reddit-boot-montage/assets/clips/aw_gp.mp4` (1920x1080, coupé à 200 s dans IMG_1111.MOV).

Preuve Vita : sur les images brutes (`reddit-boot-montage/thumb/src/aw_204.png`, `aw_206.png`, `aw_208.png`, `aw_211.png`), on voit la main de Louis et la console avec la sérigraphie « PS VITA ». Session Claude `354a07ab` (projet thaw-vita), 9 octobre 2026, 09:37.

Traitement : redressement de perspective sur l'écran de la Vita (mêmes coins que la session d'origine, `perspective=42:420:830:437:0:872:828:869`), puis mise à 960x544. Une fine bordure rose (le cadre de la console) reste sur le bord droit de certaines images : rogner 4 à 6 px si besoin.

| Fichier | Instant dans `aw_gp.mp4` | Contenu |
|---|---|---|
| `aw_01_varial_heelflip_vita.png` | 3,30 s + 15 images (≈ 3,8 s) | Hollywood : planche en rotation pendant un varial heelflip, combo « 634 X 3 » |
| `aw_02_combo_5475_neons_vita.png` | 25/3 s (≈ 8,3 s) | Rue de Hollywood aux néons (Foxy, Skull Theater), combo validé « 5,475 », score 5475 |
| `aw_03_hollywood_745x4_vita.png` | 16/3 s (≈ 5,3 s) | Walk of Fame (étoiles au sol), enseigne Beverly Hills, combo « 745 X 4 » en manual |

Défaut visible : le ciel est violet (skybox pas encore rendue à ce stade du port).

## Captures natives de la Vita (5 octobre 2026)

Prises par le serveur de debug du jeu sur la console (`vctl.py shot`, image du framebuffer à 960x544). Les PNG d'origine (`~/thaw-work/out/...`) ont été supprimés. Ces fichiers sont les copies conservées dans les transcriptions des sessions Claude, ré-encodées en JPEG par l'outil.

| Fichier | Fichier d'origine | Session | Preuve |
|---|---|---|---|
| `aw_04_hollywood_capture_native.jpg` | `~/thaw-work/out/console-anim/shots/a06_c30.png`, 5 oct. 21:12 | sous-agent `aa289485` de la session `cdc3e4e0` | rapport `~/Documents/thaw-vita/thaw-re/reports/console_anim.md` ligne 64 : « HUD ui-2d visible (`a06_c30.png`) », eboot a06 installé sur THAW00001 |
| `aw_05_follow_my_line_capture_native.jpg` | `~/thaw-work/out/user3/fml.png`, 5 oct. 22:14 | session `cdc3e4e0` | commande d'origine : `vctl.py shot` puis copie de `vita/build/shots/last.png`, pendant que Louis jouait la mission « Follow my line » sur la Vita |
