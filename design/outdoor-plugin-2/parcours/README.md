# 13 — Parcours utilisateur détaillé et maquettes

Ouvrir [`storyboard.html`](storyboard.html) dans un navigateur (fichier autonome, aucun accès réseau). Les captures sont dans [`captures/`](captures/) (une par étape, plus le bilan).

Le storyboard suit **une** conversation réelle de bout en bout (ski de randonnée en Vanoise, données Camptocamp capturées) et montre, pour chaque étape : l'écran, le rôle du modèle et du skill, les messages hôte ↔ vue, le travail du serveur (cache trouvé ou non) et le nombre cumulé d'appels à l'API Camptocamp.

| # | Étape | Qui agit | Appels API cumulés |
|---|---|---|---|
| 1 | Question en langage naturel → `search_routes` | modèle | 1 |
| 2 | Résultats inline → `show_routes` (même critères, cache) | modèle, vue | 1 |
| 3 | Ouvrir une fiche → `get_route` depuis la vue (mémo anti double clic) | utilisateur, vue | 2 |
| 4 | Zoom sécurité : texte contributeur hostile, ce que voient l'utilisateur et le modèle | serveur, vue | 2 |
| 5 | Sélection → `ui/update-model-context` (aucun texte contributeur) | utilisateur, vue | 2 |
| 6 | Comparaison avec les données déjà chargées → `ui/message` en brouillon | utilisateur, vue | 2 |
| 7 | Analyse par l'assistant → `get_route` ×2 (une fiche déjà en cache) | modèle | 3 |
| 8 | Préparer la sortie → gabarit « à préciser », skill `preparation` | utilisateur, modèle | 3 |
| 9 | Variante sans interface (terminal, Cursor) | modèle | 1 |
| 10 | États : chargement, vide, erreur, champ absent, lieu approximatif, plein écran refusé | vue | — |

Bilan : **6 appels d'outil, 3 appels API** pour tout le parcours, contre environ 8 pour une vue naïve. Les étapes 1–3 sont mesurées dans le spike ; les suivantes découlent de la conception et seront mesurées au lot B-06.

Les écrans détaillés (Explorer plein écran, fiche, comparaison, mobile, sombre) restent ceux du [prototype interactif](../prototype/README.md).

Ce que ce storyboard fixe pour le développement :

1. La vue ne déclenche **jamais** d'appel que l'utilisateur n'a pas provoqué par un clic.
2. Le modèle décide seul de compléter une donnée manquante ; la vue affiche « — ».
3. Le contexte transmis au modèle par la vue ne contient que des champs structurés et des URL.
4. Chaque action qui parle à l'assistant passe par un brouillon relisible quand l'hôte le permet.
