# Le port impossible

Slides du talk de Louis Ammonique pour le meetup GenAI Nantes — S5E04 « Open mic ».

## Lancer la présentation

Python 3 est le seul prérequis. Aucune installation npm ni connexion Internet n’est nécessaire.

- **macOS** : double-cliquer sur `Lancer.command`. Si macOS bloque l’ouverture, faire clic droit → **Ouvrir**.
- **Windows** : double-cliquer sur `Lancer.bat`.
- **Linux** : lancer `./Lancer.sh`.

Dans un terminal, depuis ce dossier :

```sh
python3 lancer.py
```

Sous Windows, si `python3` n’est pas reconnu :

```bat
py -3 lancer.py
```

Le lanceur démarre un serveur local et ouvre automatiquement les slides dans le navigateur. Laisser la fenêtre du terminal ouverte pendant la présentation, puis utiliser **Ctrl+C** pour arrêter.

Ne pas ouvrir directement `index.html` : les modules JavaScript et certains médias ont besoin du serveur local fourni par `lancer.py`.
