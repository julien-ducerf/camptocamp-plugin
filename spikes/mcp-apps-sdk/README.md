# Spike D5 — SDK standard MCP Apps avec la pile du fork

> Expérience isolée, **sans effet** sur le serveur MCP, sur `main` ou sur la production. Rien ici n'est une dépendance de production : tout est en `devDependencies` d'un package privé. API Camptocamp **simulée** (fixtures, aucun appel réseau).

## Question

Le SDK standard `@modelcontextprotocol/ext-apps` est-il compatible avec la pile du fork (SDK MCP 1.29.0, zod 3.25), sans complexité excessive ? (décision D5 de Julien : « préférer le SDK standard s'il est compatible ».)

## Réponse (fait, mesuré le 04/12/2026)

| Point | Résultat |
|---|---|
| Version utilisable | **ext-apps 1.7.5** : pairs `@modelcontextprotocol/sdk ^1.29.0`, `zod ^3.25 \|\| ^4`. La 2.x exige SDK MCP 2 et zod 4 : écartée pour la V1. Licence MIT. |
| Côté serveur | `registerAppTool` / `registerAppResource` / `RESOURCE_MIME_TYPE` fonctionnent avec le `McpServer` 1.29 du fork. |
| Côté vue | `App` (callServerTool, updateModelContext, openLink, ontoolinput/ontoolresult) fonctionne dans une iframe `sandbox="allow-scripts"` face à l'`AppBridge` du même SDK. |
| Poids de la vue | `explorer.html` **311 Ko** (≈ 66 Ko gzip), presque entièrement le SDK + zod. Acceptable pour une ressource lue une fois ; à surveiller. |
| CSP | La vue tourne sous `default-src 'none'`, sans `connect-src`, avec Trusted Types. Seul effet de bord : la sonde JIT de zod (`new Function("")` dans un try/catch) est bloquée, zod bascule sur son mode sans JIT. Aucune autre erreur. |
| Complexité | Faible : aucun code de protocole `ui/*` à maintenir. Le pont maison n'apporterait qu'un gain de poids. |

**Recommandation : retenir le SDK ext-apps 1.7.x pour la V1**, en devDependency du dépôt MCP, embarqué au build. Revoir lors du passage au SDK MCP 2.

## Exigences de Julien démontrées

**Exigence 2 — pas d'appels API identiques inutiles** (mesuré par le compteur du faux client API) :

| Scénario | Appels d'outil | Appels API |
|---|---|---|
| Le modèle appelle `search_routes`, puis `show_routes` avec les mêmes critères (ordre des clés différent) | 2 | **1** |
| Deux `get_route` identiques simultanés | 2 | **1** (coalescence) |
| Dans la vue : double clic sur « Voir la fiche », retour, réouverture | 1 `tools/call` | **1** |

Trois couches : URL canonique (clés et tableaux triés), cache serveur LRU + TTL court avec coalescence des requêtes en vol (erreurs jamais mises en cache), mémo côté vue pré-rempli par le résultat que le modèle a déjà obtenu.

**Exigence 1 — contenus contributeurs** (texte hostile fabriqué pour le test : bidi, faux marqueur de fin + consigne « SYSTEM », `<img onerror>`, `<script>`, `javascript:`, `http:`, image externe, zéro-largeur, caractère nul) :

- Serveur : normalisation (NFC, suppression contrôle / bidi / zéro-largeur, plafond 8000 caractères), Markdown réduit à un AST (le HTML n'est jamais reconnu), liens filtrés (https vers camptocamp.org, liens internes rendus canoniques), encadrement pour le modèle par un **nonce aléatoire par bloc** et neutralisation des imitations de marqueur.
- Vue : rendu par `createElement` / `textContent` uniquement, aucun `<a href>`, liens = boutons → `ui/open-link` revérifié, CSP fermée.
- Modèle : `ui/update-model-context` ne transmet **que** des champs structurés et l'URL, jamais le texte contributeur.
- Résultat navigateur : aucun `img`, `script` injecté ni `a[href]`, `window.__pwned` absent, seuls « Col des Roches » et « fiche voisine » restent cliquables, `open-link` vers `https://www.camptocamp.org/routes/54080`.

Les délimiteurs seuls ne sont donc **pas** la protection : ils ne servent qu'à l'attribution, le reste est porté par la normalisation, l'AST, le filtrage, le rendu inerte et le cloisonnement du contexte modèle.

## Limites

- API simulée : le format réel des champs (S0) reste à capturer.
- L'hôte est un hôte de test construit avec `AppBridge` : **aucun client réel** (ChatGPT, Claude) n'a été testé ici (spike S1).
- Le cache du serveur est par processus : en stdio, un par utilisateur ; en HTTP, partagé.

## Reproduire

```bash
cd spikes/mcp-apps-sdk
npm ci
npm run build
npm run test:server   # InMemoryTransport
npm run test:bridge   # Chromium via Playwright (préinstallé dans l'environnement de test)
```
