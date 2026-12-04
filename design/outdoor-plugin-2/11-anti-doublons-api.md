# 11 — Aucun appel API identique inutile (exigence 2)

> Exigence de Julien (04/12/2026) : « Garantir qu'une interaction entre le modèle et l'UI ne provoque pas inutilement plusieurs appels identiques à l'API CampToCamp. »
> Statut : **conception validée par un spike** (mesures ci-dessous). Rien n'est appliqué au fork.

## 1. D'où viendraient les doublons

| Source | Exemple |
|---|---|
| Modèle puis rendu | le modèle appelle `search_routes`, puis `show_routes` avec les mêmes critères |
| Arguments équivalents | `{location, activities, limit}` et `{limit, activities, location}` ; `["a","b"]` et `["b","a"]` |
| Interactions de la vue | double clic, retour puis réouverture d'une fiche, re-rendu |
| Vue puis modèle | la vue charge une fiche, puis le modèle la demande pour répondre |
| Requêtes simultanées | deux `get_route` identiques en vol |
| Boucles | réessai automatique après erreur, préchargement « au cas où » |

## 2. Trois couches

| Couche | Où | Règle |
|---|---|---|
| **URL canonique** | client API du serveur | clés triées, tableaux triés, valeurs vides retirées : deux appels équivalents donnent la même clé |
| **Cache serveur** | processus MCP | LRU (200 entrées) avec TTL court ; **coalescence** des requêtes en vol (une seule requête réseau pour N demandes simultanées) ; erreurs **jamais** mises en cache ; copies défensives (`structuredClone`) ; métriques hits / coalesced / misses |
| **Mémo de la vue** | iframe | clé outil + arguments triés → promesse ; pré-rempli par le résultat que l'hôte transmet (`tool-result`) ; supprimé en cas d'erreur |

Règles de comportement de la vue :

- elle **ne relance jamais** une recherche dont elle a reçu le résultat ;
- elle **ne précharge rien** : la comparaison se fait avec les données déjà chargées, un champ manquant reste « — » ;
- un clic = un essai, aucun réessai automatique ;
- le bouton cliqué est désactivé pendant le chargement.

`show_routes` partage le code et le cache de `search_routes` : c'est un outil de rendu, pas un second client API.

## 3. Durées proposées (hypothèses à calibrer)

| Ressource | TTL proposé | Raison |
|---|---|---|
| Recherche | 5 min | couvre l'enchaînement modèle → vue → retour ; une liste peut changer avec de nouvelles contributions |
| Fiche itinéraire, waypoint | 15 min | couvre une conversation ; une fiche est descriptive, pas une donnée de conditions |
| Sorties datées (V2) | 2 min | plus vivantes |

Le spike utilise 2 min partout. Les valeurs finales seront fixées au lot B-20 après mesure.

## 4. Mesures du spike (04/12/2026, API simulée)

| Scénario | Appels d'outil | Appels API |
|---|---|---|
| `search_routes` puis `show_routes`, clés réordonnées | 2 | **1** |
| Deux `get_route` identiques simultanés | 2 | **1** (coalescence) |
| Vue : double clic, retour, réouverture d'une fiche | 1 `tools/call` | **1** |
| Parcours complet du storyboard (étapes 1–8) | 6 | **3** (dont 2 mesurés, 1 déduit) |

## 5. Portée et limites

- **stdio** : un processus par client, donc un cache par utilisateur et par session de l'hôte. Le partage vue ↔ modèle fonctionne parce que les deux passent par le même serveur.
- **HTTP (D4, étude)** : le cache serait partagé entre utilisateurs, ce qui protège mieux l'API bénévole ; à combiner avec le plafond de concurrence de l'upstream (`src/api/upstream.ts`).
- Le cache ne doit jamais servir à masquer une erreur : une erreur est affichée, pas remplacée par une ancienne donnée.
- Un hôte peut lui-même rappeler un outil ; on ne le contrôle pas, mais le cache le rend sans effet sur l'API.

## 6. Tests de non-régression

Compteur d'appels sur le faux client API, pour chaque scénario du §4 ; test de non-mise en cache des erreurs ; test d'expiration TTL avec horloge simulée ; test Playwright du mémo de la vue.
