# Chifoumi Challenge

Développe un bot capable d'affronter le boss dans une partie de pierre-feuille-ciseaux. Le client JavaScript communique avec le serveur du challenge.

## Règles du jeu

- Les trois signes sont `rock` (pierre), `paper` (feuille) et `scissors` (ciseaux).
- Une manche dure 60 secondes.
- Tu ne peux jouer qu'une fois par manche et ton choix est définitif.
- Tu ne peux pas rejouer le dernier signe que tu as joué.
- Une victoire rapporte 1 point, une égalité 0 point, une défaite ou une absence retire 1 point.
- Le signe du boss reste secret jusqu'à la fin de la manche.

## 1. Installation

Installe Node.js (version 18 minimum, version 24 LTS recommandée). Vérifie la version installée :

```bash
node --version
```

Clone le dépôt, puis installe les dépendances :

```bash
git clone https://github.com/SixCamille/chifoumapi-client.git
cd chifoumapi-client
npm install
```

## 2. Configuration

Crée un fichier `.env` à partir de `.env.example`.

Sous Linux, macOS ou Git Bash :

```bash
cp .env.example .env
```

Sous Windows (PowerShell) :

```powershell
Copy-Item .env.example .env
```

Renseigne ton jeton d'authentification (token) dans le fichier `.env` :

```dotenv
CHIFOUMI_TOKEN=ton-token-prive
```

Ne partage pas ce jeton.

## 3. Lancement du bot

```bash
npm start
```

Toutes les deux secondes, après le traitement de la requête précédente, le bot consulte la manche en cours. Si elle est ouverte et qu'il ne l'a pas encore jouée depuis son lancement, il choisit un signe et l'envoie au serveur.

Lorsque le serveur accepte le signe, le bot mémorise le numéro de la manche et le signe joué.

```text
Serveur : https://chifoumi.formatrice-ia.fr
[manche 30451234] signe joué : rock
```

Les erreurs renvoyées par l'API s'affichent dans le terminal.

Pour arrêter le bot, utilise **Ctrl+C**. Les informations mémorisées localement sont perdues au redémarrage.

## 4. Ma stratégie

### L'idée

Le boss n'a pas le droit de rejouer son dernier signe. Il ne lui reste donc que deux signes possibles, et l'un des deux bat l'autre.

Je joue le plus fort des deux. Soit le boss joue le plus faible et je gagne, soit il joue le même que moi et je fais égalité. Dans les deux cas, je ne perds pas.

| Dernier signe du boss | Il peut jouer | Je joue |
| --- | --- | --- |
| ciseaux | pierre ou feuille | feuille |
| feuille | pierre ou ciseaux | pierre |
| pierre | feuille ou ciseaux | ciseaux |

J'appelle ce choix le « signe sûr ».

### Ne pas rejouer mon dernier signe

Moi non plus, je n'ai pas le droit de rejouer mon dernier signe. La fonction `signePossible` l'enlève de la liste avant de choisir.

En général, ça ne me gêne pas : le dernier signe du boss change à chaque manche, donc mon signe sûr change aussi.

### Les statistiques

Le boss a peut-être des habitudes. La fonction `signeProbableDuBoss` regarde ce qu'il a joué par le passé, juste après le même signe.

Si un signe revient plus de 75 % du temps, sur au moins 10 observations, je joue le signe qui le bat. Sinon, je garde mon signe sûr.

Pourquoi 75 % ? En quittant le signe sûr, je risque de perdre. Par le calcul, ça devient intéressant au-dessus de 2 fois sur 3. J'ai pris un peu plus, pour ne pas confondre une habitude avec un hasard.

### Si je n'ai pas d'information

- Pas d'historique : je joue le signe sûr.
- Dernier signe du boss inconnu (première manche) : je commence par feuille, si j'ai le droit. Sinon, je joue le premier signe autorisé.
- Signe sûr interdit : je joue aussi le premier signe autorisé.

### Les informations utilisées

| Information | Où je la trouve |
| --- | --- |
| Mon dernier signe | gardé en mémoire par le bot (`lastSign`) |
| Dernier signe du boss | `GET /rounds/current` (`boss_last_sign`) |
| Anciens signes du boss | `GET /matches` (`boss_sign`) |

### Les tests

La stratégie a été rejouée sur 81 vraies manches du boss, puis contre des boss simulés sur l'ordinateur.

| Boss | Signe sûr seul | Avec les statistiques |
| --- | --- | --- |
| Vrai boss | 46 victoires, 34 égalités, 0 défaite | pareil |
| Simulé, joue au hasard | 0,50 point par manche | 0,49 point par manche |
| Simulé, a une habitude 9 fois sur 10 | 0,10 point par manche | 0,61 point par manche |

Contre le vrai boss, les statistiques n'ont rien changé pour l'instant. Je les garde au cas où il prendrait une habitude.

Le seuil de 75 % a été choisi avec ces mêmes 81 manches. Avec un seuil de 2 fois sur 3, le bot réagissait trop vite et perdait 7 points.

### Les limites

- Si je redémarre le bot, il oublie mon dernier signe. Le serveur peut alors refuser mon coup jusqu'à la manche suivante.
- Si le boss joue toujours dans l'ordre pierre, ciseaux, feuille, je fais toujours égalité, car le signe gagnant est celui que je viens de jouer. Dans l'ordre inverse, je gagne à chaque fois.
- Si le boss joue au hasard, je ne peux pas gagner plus d'une manche sur deux en moyenne.
- Au démarrage, si l'historique ne se charge pas, le bot attend et réessaie avant de jouer.

## Organisation du projet

| Fichier | Rôle |
| --- | --- |
| `bot.js` | Boucle de jeu, mémorisation et gestion des erreurs |
| `api.js` | Requêtes HTTP et traitement des réponses |
| `strategy.js` | Choix du signe |
| `.env.example` | Modèle de configuration |
| `package.json` | Dépendances et commandes npm |

## API

Adresse du serveur : https://chifoumi.formatrice-ia.fr

| Méthode et route | Utilité |
| --- | --- |
| `GET /health` | Vérifier que le serveur répond |
| `GET /rules` | Consulter les règles du jeu |
| `GET /rounds/current` | Récupérer la manche en cours |
| `POST /rounds/current/actions` | Envoyer un signe, par exemple `{"sign":"rock"}` |
| `GET /bots` | Consulter les bots |
| `GET /matches` | Consulter les matchs |
| `GET /leaderboard` | Consulter le classement |

Le client transmet le jeton d'authentification dans l'en-tête HTTP `Authorization`. Le serveur ne révèle le signe du boss ni les choix des autres participants avant la résolution de la manche.
