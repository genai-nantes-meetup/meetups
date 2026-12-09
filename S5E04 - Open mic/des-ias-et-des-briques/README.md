# Des IAs et des briques

**Rémi Wetteren · Namstudio · Meetup GenAI Nantes · 8 décembre 2026**

Une présentation animée et interactive en français sur BrickGen. Le parcours suit les essais de génération de maquettes en briques, la préparation du corpus, le fine-tuning, puis le passage à Brickwright et à la génération procédurale.

## Voir la présentation

Depuis le dossier extrait, lancer un serveur local avec Python 3.

```sh
python3 -m http.server 4815 --bind 127.0.0.1
```

Ouvrir [la présentation locale](http://127.0.0.1:4815/) dans un navigateur récent compatible WebGL 2.

| Touche | Action |
| --- | --- |
| →, ↓, Espace ou Page suivante | Avancer |
| ←, ↑ ou Page précédente | Revenir en arrière |
| F | Plein écran |
| B | Écran noir |
| 0–9 | Accéder aux chapitres |
| Fin | Ouvrir les remerciements |

Quelques accès directs depuis la page de présentation. Ajouter `?at=skills` pour la galerie des huit skills, `?at=brickwright` pour le passage à la génération procédurale ou `?at=annexe` pour le budget RunPod.

## Publier sur GitHub Pages

Copier le contenu de ce dossier à la racine du dépôt en conservant `.nojekyll`. Dans **Settings → Pages**, choisir **Deploy from a branch**, puis la branche de publication et le dossier **/ (root)**. Le site sert directement `index.html`. Les fichiers sont chargés par chemins relatifs, ce qui permet aussi de placer la présentation dans un sous-dossier d’un site statique existant.

La démo du Curator est enregistrée. Le film du chapitre « Le réveil » est lu depuis YouTube et demande une connexion Internet. Un bouton permet de poursuivre la présentation depuis cette diapositive.

## Modifier le diaporama

`index.html` contient les styles et le point d’entrée. `js/story.js` définit le déroulé. Les animations et les exemples interactifs sont dans `js/`. Les médias, les polices et les maquettes LDraw prêtes à afficher sont dans `assets/`. Les exemples de code Brickwright et LDraw sont dans `examples/`. Three.js est fourni dans `vendor/`. Le diaporama tourne directement dans le navigateur, sans étape de compilation.

## Licence et crédits

Le code original du diaporama, dans les fichiers HTML, JavaScript et les exemples de code, est sous [licence MIT](LICENSE). Les textes et les illustrations originaux de Rémi Wetteren sont sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les éléments tiers conservent leurs licences et attributions indiquées dans [les crédits](CREDITS.md).
