# Kit de vérification dans de vrais hôtes MCP Apps

But : vérifier **dans Claude Desktop et ChatGPT** (pas dans un hôte simulé) que les fonds de carte retenus en D-C1
se chargent sous la CSP que le plugin déclare, et relever ce que l'hôte bloque. Spike isolé : n'appelle pas
l'API Camptocamp, n'utilise aucun proxy de tuiles, n'écrit rien, ne touche pas au serveur de production.

## Ce que le kit affiche

Un outil unique, `verifier_fonds_carte`, et une vue avec 6 cartes Leaflet centrées sur des points Camptocamp réels :

| Cas | Point (API Camptocamp, EPSG:3857) | Fond testé |
|---|---|---|
| fr | Mont Pourri, sommet (37916) | IGN Plan IGN v2 |
| fr-scan | même point | IGN SCAN 25 touristique (accès libre non vérifié) |
| ch | De Chalais en aller-retour (197338), Valais | swisstopo carte nationale |
| it | Arête du Brouillard (175866) | OpenTopoMap |
| border | La Poire (1860800), Italie + France | IGN hors de France |
| ch-edge | même point frontalier | swisstopo hors de Suisse |

Sous chaque carte : statut (ok, partiel, échec), tuiles chargées, erreurs. Le bouton « Envoyer le diagnostic »
poste le résultat dans la conversation (`ui/message`) : compteurs, agent utilisateur et violations CSP, rien d'autre.

Domaines déclarés dans `_meta.ui.csp.resourceDomains` : `https://data.geopf.fr`, `https://wmts.geo.admin.ch`,
`https://tile.opentopomap.org`. `connectDomains` est vide.

## Préparer (une fois, sur ta machine, Node ≥ 22)

```bash
cd spikes/host-check
npm install
npm run build     # produit src/host-check.html (non versionné)
npm test          # contrôle local du contrat MCP et du rendu (les tuiles échouent sans réseau, c'est attendu)
```

## Protocole A : Claude Desktop (stdio, local)

1. Ajouter dans la configuration MCP de Claude Desktop, avec le chemin absolu du dépôt :
   ```json
   { "mcpServers": { "camptocamp-host-check": { "command": "node", "args": ["/CHEMIN/camptocamp-plugin/spikes/host-check/src/server.mjs"] } } }
   ```
   C'est un serveur **à part** : il ne remplace pas le serveur CampToCamp existant.
2. Redémarrer Claude Desktop, ouvrir une conversation, demander : « Lance l'outil verifier_fonds_carte ».
3. Attendre 10 secondes, passer en plein écran, faire une capture, cliquer sur « Envoyer le diagnostic ».
4. Refaire avec le thème sombre et la fenêtre étroite (simulation mobile).
5. Retirer l'entrée de la configuration à la fin.

## Protocole B : ChatGPT (tunnel HTTPS temporaire)

Voir `design/outdoor-plugin-2/17-recette-chatgpt.md`. En bref, **après validation explicite de Julien** :
`brew install cloudflared`, puis `./tester-chatgpt.sh` (serveur `src/http.mjs` sur 127.0.0.1, chemin secret,
arrêt automatique après 60 min) ; ajouter l'URL affichée dans ChatGPT web → Plugins → Add custom MCP server,
sans authentification ; tester web, Desktop et mobile ; Ctrl+C puis supprimer le plugin. Jamais sur le VPS.

Contrôle local du mode HTTP : `node test-http.mjs`.

## Grille de résultats à remplir

| Hôte | Surface | fr | fr-scan | ch | it | border | ch-edge | Violations CSP | Remarques |
|---|---|---|---|---|---|---|---|---|---|
| Claude Desktop | macOS clair | | | | | | | | |
| Claude Desktop | sombre, étroit | | | | | | | | |
| ChatGPT | Desktop | | | | | | | | |
| ChatGPT | mobile | | | | | | | | |

Lecture attendue :
- `border` et `ch-edge` montrent si IGN et swisstopo couvrent l'autre côté de la frontière. La règle V1 ne
  dépend pas de ce résultat (un résultat frontalier ou mixte prend OpenTopoMap), mais il dit si une règle plus fine est possible plus tard.
- `fr-scan` en échec confirme qu'il faut s'en tenir à Plan IGN v2 sans clé en V1.
- Un échec généralisé avec violations CSP signifie que l'hôte a restreint les domaines déclarés : la vue réelle
  doit alors afficher le bandeau « Fond de carte indisponible » et garder la liste (testé dans `spikes/carto`).

## Limites connues

- La vue pèse environ 480 Ko non compressés, car elle embarque le SDK ext-apps et zod en plus de Leaflet : sans
  importance pour un kit, à surveiller pour la vue de production.
- Attributions affichées : provisoires, voir `design/outdoor-plugin-2/16-validation-fonds-et-hotes.md`.
