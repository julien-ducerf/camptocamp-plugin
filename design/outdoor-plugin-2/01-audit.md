# 01 — Audit de l'existant

> Dossier de conception CampToCamp Outdoor Plugin 2.0 · audit réalisé le 4 décembre 2026, en lecture seule.
> Légende : **[Fait]** vérifié dans le code, un journal Obsidian ou une source officielle · **[Hypothèse]** déduction non prouvée · **[À confirmer]** nécessite une action de Julien.

## 1. Sources inspectées

| Source | Version / état inspecté | Méthode |
|---|---|---|
| `julien-ducerf/mcp-camptocamp` (fork) | `main` @ `910e29b` (29/07/2026) | clone, lecture, `npm ci`, `vitest`, `tsc` |
| `julien-ducerf/camptocamp-plugin` | `main` @ `4cfea8c` (28/08/2026) | clone, lecture, comparaison du `dist/` embarqué |
| `olaurendeau/mcp-camptocamp` (upstream) | `main` @ `7f686b7` (10/10/2026), release `1.5.0` | clone, lecture code et docs |
| `modelcontextprotocol/ext-apps` | `main` @ `87bcdc8` (25/11/2026), SDK `2.1.0`, spec `2026-01-26` | lecture spec et README |
| `openai/mcp-extensions` | `main` @ `39f91ad` (05/11/2026), SDK TS `0.2.1` | lecture `docs/spec.md`, `patterns.md`, plugin d'exemple |
| Obsidian `04 - Projets/AI Platform 2/` | notes listées en §7 | lecture seule via le connecteur Obsidian |

## 2. Le MCP (fork `julien-ducerf/mcp-camptocamp`)

### 2.1 Les six outils et leurs contrats actuels [Fait]

Tous renvoient **uniquement du texte** (`content[0].type = "text"`), sans `structuredContent`, sans `outputSchema`, sans `annotations`, sans `title`.

| Outil | Entrées (contrat à préserver) | Sortie texte actuelle |
|---|---|---|
| `search_routes` | `query?`, `location?`, `activities?[]`, `global_rating_min/max?`, `rock_free_rating_min/max?`, `elevation_min/max?`, `height_diff_min/max?`, `orientations?[]`, `bbox?`, `sort?`, `offset=0`, `limit=10 (1–50)` | `Found N route(s)…` puis `- [id] titre (activités) \| Max elevation \| Rating \| Free grade \| Difficulties height` |
| `get_route` | `id` | titre, activités, cotations (globale, libre, obligatoire, engagement, équipement), altitudes min/max, dénivelés +/−, description, remarques, matériel |
| `search_waypoints` | `query`, `limit=10` | `- [id] titre (type) \| altitude` |
| `get_waypoint` | `id` | type, altitude, coordonnées WGS84 (converties depuis EPSG:3857), description, accès |
| `search_user_outings` | `user_id`, `limit=10` | `- [id] titre (activités) \| date \| altitude max \| cotation` |
| `get_outing` | `id` | auteur, date(s), participants, cotations, conditions (note), altitudes, dénivelés, description, itinéraire, conditions, météo, horaires, itinéraires associés |

### 2.2 Enrichissements propres au fork [Fait]

Un seul commit fonctionnel (`781bb54`, 29/07/2026) au-dessus de l'upstream `1.0.3`, plus la réécriture du README (`910e29b`) :

- paramètre `location` : résolution automatique d'un nom de lieu en waypoint Camptocamp (correspondance exacte FR, puis toute langue, **sinon premier résultat**) ;
- filtres de `search_routes` : activités multiples, cotation globale min/max, cotation libre min/max, altitude, dénivelé, orientations, `bbox`, `sort`, `offset` ;
- normalisation des alias FR/EN (activités, orientations) et validation séparée cotation alpine / cotation libre, avec messages d'erreur correctifs ;
- `src/converters/routes.ts` + `tests/tools/routes-converters.test.ts`.

Les cinq autres outils sont **inchangés** par rapport à l'upstream `1.0.3`.

### 2.3 Qualité et outillage [Fait]

- `npm ci` + `vitest run` : **43 tests, 5 fichiers, tous verts** ; `tsc --noEmit` OK (Node 22.23 dans l'environnement d'audit).
- Dépendances de production : `@modelcontextprotocol/sdk ^1.0.0` (verrouillé à `1.29.0`), `zod ^3.23.8`. Aucune autre.
- Transport : **stdio uniquement**. Pas de mode HTTP dans le code.
- Licence : MIT, copyright Olivier Laurendeau. Les ajouts du fork sont publiés sous la même licence ; aucune ligne de copyright pour le fork.

### 2.4 Limites et risques techniques

| # | Constat | Gravité | Type |
|---|---|---|---|
| M1 | Sorties uniquement textuelles : une UI devrait **re-parser du texte** pour afficher des fiches. Inacceptable (fragile, duplication de logique). | Bloquant pour l'UI | [Fait] |
| M2 | **Aucune URL canonique** n'est renvoyée, alors que le skill exige un lien vers chaque fiche et interdit de le fabriquer. Résultat : le skill ne peut jamais afficher de lien conforme. | Élevée (incohérence skill/MCP) | [Fait] |
| M3 | `search_routes` ne renvoie ni orientation, ni dénivelé total, ni durée, alors que l'API les fournit probablement en liste. | Moyenne | [Hypothèse] : à vérifier sur une réponse réelle de l'API |
| M4 | `get_route` n'expose ni orientations, ni durée, ni waypoints associés, ni sorties récentes, ni géométrie, alors que ces champs existent dans l'API (le type `RouteDetail` déclare déjà `durations`, `main_waypoint_id`, `geometry`). | Élevée pour la fiche itinéraire | [Fait] pour le code, [Hypothèse] pour le contenu exact de l'API |
| M5 | Le texte saisi par les contributeurs Camptocamp (description, conditions…) est injecté **brut** dans le contexte du modèle, sans balisage « contenu utilisateur ». Risque d'injection de consignes. L'upstream a corrigé ce point (marqueurs `[begin/end user-written text]`). | Élevée (sécurité) | [Fait] |
| M6 | Résolution de `location` : sans correspondance exacte, le **premier** waypoint est pris silencieusement ; le lieu effectivement retenu n'est pas renvoyé. L'utilisateur ne peut pas détecter une mauvaise interprétation. | Moyenne | [Fait] |
| M7 | Pas de filtre de cotation ski (Toponeige, Labande), randonnée (T1–T5), glace, mixte, via ferrata : la recherche ski de randonnée et randonnée est peu filtrable. | Moyenne (UX Explorer) | [Fait] |
| M8 | Champs numériques testés par « vérité » (`if (waypoint.elevation)`) : une valeur `0` serait masquée. Mineur. | Faible | [Fait] |
| M9 | Pas d'`annotations` (`readOnlyHint`, `idempotentHint`, `openWorldHint`) : les clients peuvent demander une confirmation inutile ; ChatGPT les utilise pour la revue. | Faible à moyenne | [Fait] |
| M10 | `server.json`, `Dockerfile`, `publish.yml` désignent encore `@olaurendeau/mcp-camptocamp` et `ghcr.io/olaurendeau/...`. Un tag `v*` poussé sur le fork lancerait une publication npm/GHCR/registre MCP sous l'identité upstream (échec probable, mais action externe non voulue). | Moyenne (distribution) | [Fait] |
| M11 | Version déclarée par le serveur : `1.0.0` dans `src/index.ts`, `1.0.3` dans `package.json`. Explique l'écart constaté sur le VPS (§5). | Faible | [Fait] |
| M12 | Les liens du README et de plusieurs notes pointent vers `github.com/jducerf/...` alors que les dépôts inspectés sont sous `julien-ducerf`. | Faible (documentation) | [Fait] pour l'écart, [À confirmer] : redirection ou ancien compte |

## 3. L'upstream a fortement divergé [Fait]

L'upstream est passé de `1.0.3` (14/07/2026) à **`1.5.0` (10/10/2026)** : 161 commits, revue par PR, couverture ≥ 95 %, tests de contrat sur l'API réelle.

| Capacité | Fork (`1.0.3` + filtres) | Upstream `1.5.0` |
|---|---|---|
| Outils | 6 | 15 (zones, livres, articles, `search_outings`, `get_outings`, `outing_stats`…) |
| URL canonique dans les sorties | non | oui (`**URL**: https://www.camptocamp.org/<type>/<id>`) |
| Langue (`lang`) | FR codé en dur | 9 langues, repli documenté |
| Texte contributeur balisé | non | oui |
| Annotations / titres / instructions serveur | non | oui |
| Transport HTTP | non | oui (Streamable HTTP sans état, jeton bearer obligatoire, `/healthz`, limitation à 4 requêtes simultanées vers l'API) |
| `structuredContent` / `outputSchema` | non | **non** (texte uniquement, lui aussi) |
| Recherche par nom de lieu libre | **oui** (`location`) | non (`area_id` / `waypoint_id` après `search_areas`) |
| Filtres multiples (activités[], orientations[]) | **oui** | non (`activity` unique, pas d'orientation) |
| Cotations | globale + libre | 20 systèmes via `rating_system` |
| Node | ≥ 18 | ≥ 22 |

**Conséquence majeure :** le contrat de `search_routes` est désormais **incompatible** entre fork et upstream (`activities[]` vs `activity`, `global_rating_min` vs `rating_system`/`rating_min`, `height_diff_min` vs `height_diff_up_min`, `location` absent). Un simple rebase sur l'upstream casserait le contrat du fork. Voir la décision D1.

## 4. Le package Agent Plugins (`julien-ducerf/camptocamp-plugin`)

### 4.1 Contenu [Fait]

- `plugin.json` (schéma Agent Plugins 1.0.0, `name: camptocamp`, `version: 0.2.0`, licence MIT, auteur « AI Platform 2 », `repository: github.com/jducerf/camptocamp-plugin`).
- `mcp.json` : un serveur stdio `node ${PLUGIN_ROOT}/mcp/dist/index.js`, `cwd: ${PLUGIN_ROOT}`.
- `mcp/` : build du fork + `package.json` (identité `@olaurendeau/mcp-camptocamp 1.0.3`) + **`node_modules/` versionné dans Git** (3 378 fichiers, 25 Mo, dépendances de production seulement : SDK MCP `1.29.0`, `zod 3.25.76`, express, hono, etc.).
- `skills/camptocamp/SKILL.md` : un skill unique (voir [06-skills.md](06-skills.md)).
- `assets/ctc.png`, `README.md`, `LICENSE`, `mcp/NOTICE.md`.

### 4.2 Vérifications [Fait]

- Le JavaScript du `dist/` embarqué est **identique octet pour octet** à une compilation du fork `910e29b` (seuls les source maps diffèrent par leurs chemins). Le snapshot annoncé dans `NOTICE.md` est donc exact.
- Pas de bloc `extensions["com.openai"]` dans `plugin.json` (ni interface, ni onboarding, ni icône de composer).
- Pas de `CHANGELOG`, pas de CI, pas de tag Git, pas de release.
- La NOTICE mentionne le MCP mais pas les licences des dépendances tierces vendorisées (toutes permissives à première lecture : MIT/ISC/BSD) [Hypothèse : non audité paquet par paquet].
- Le format retenu (`plugin.json` + `mcp.json` à la racine) correspond à la disposition **« Portable Agent Plugins » qu'OpenAI recommande désormais** ; `.codex-plugin/plugin.json` n'est plus qu'un repli de compatibilité [Fait : developers.openai.com/plugins/build/plugins].

### 4.3 Limites

| # | Constat | Type |
|---|---|---|
| P1 | 25 Mo de `node_modules` dans Git : diff illisibles, mises à jour de sécurité lourdes, surface d'attaque large (express, hono… inutiles pour un serveur stdio). Un bundle unique (esbuild) ferait quelques centaines de Ko. | [Fait] / [Hypothèse] sur la taille finale |
| P2 | Le plugin ne fonctionne qu'avec un client qui exécute du stdio local (ChatGPT Desktop, Codex, Claude Code, Cowork local). Rien pour ChatGPT Web ou claude.ai sans endpoint HTTPS. Ce point est correctement documenté. | [Fait] |
| P3 | Copie du MCP par recopie manuelle du build : pas de lien automatisé entre une version du MCP et une version du plugin. | [Fait] |
| P4 | Une publication locale stdio dans le répertoire public OpenAI est « limitée aux partenaires approuvés ». La voie publique passe par un MCP distant. | [Fait : developers.openai.com/plugins/deploy/desktop-only] |

## 5. Fork GitHub vs serveur historique du VPS

Je n'ai **pas** accès au VPS. Analyse fondée sur le journal du 14/11/2026.

| Élément observé sur le VPS (journal 14/11) | Fork `910e29b` | Upstream `1.0.3` | Lecture |
|---|---|---|---|
| `package.json` : `@olaurendeau/mcp-camptocamp` `1.0.3` | identique | identique | ne discrimine pas |
| `dist/index.js` déclare `1.0.0` | oui (`src/index.ts`) | oui | ne discrimine pas |
| Horodatage de `dist/index.js` : 29/07/2026 | commits du fork datés du **29/07/2026** | dernier commit upstream `1.0.3` le 14/07 | **[Hypothèse forte]** : le VPS exécute un build du fork du 29/07 |
| Pas de `.git` ni de `src/` | build seul | — | cohérent avec un déploiement par copie de `dist/` |
| `mcp-proxy` Python devant Node | non fourni par le dépôt | non fourni | couche HTTP propre au VPS, hors dépôt |

**À confirmer par Julien (lecture seule, sans redémarrage) :**

```bash
# sur le VPS
cd /opt/mcp-runtime/servers/camptocamp
grep -c '"location"' dist/tools/routes.js        # > 0 => build du fork
sha256sum dist/index.js dist/tools/routes.js dist/converters/routes.js
```

Empreintes attendues pour un build du fork `910e29b` (identique au plugin `0.2.0`) :

```
cfb8c35cd34acee9a0d0da7c442fad1f4c1a46edd6a38b3ec0439dfba42f4651  dist/index.js
bc2d0eacae6a0f7b13d5d756c8dad2d47e40d3c6dd19813c43aa44bb0aba4aaf  dist/tools/routes.js
681209365047bfc03025a604699c3e5e2e95c19736c4cd8890f3075d9455e475  dist/converters/routes.js
```

Si `dist/converters/routes.js` n'existe pas, le VPS exécute l'upstream `1.0.3` et les filtres du fork ne sont pas en production. Une empreinte différente mais un fichier présent indiquerait un build intermédiaire (compilateur différent, par exemple) : à analyser avant toute conclusion.

Autres points VPS à garder en tête : exposition **publique read-only sans authentification** (registre MCP Platform), Node exécuté derrière `mcp-proxy` Python sur `127.0.0.1:8011`. Les références `0.1.3` et `0.2.0` du registre correspondent respectivement à [Hypothèse] une ancienne version documentaire et à la version du plugin, pas à celle du serveur.

## 6. SDK MCP Apps et OpenAI MCP Extensions : capacités réelles

Détail par surface dans [02-compatibilite-surfaces.md](02-compatibilite-surfaces.md). Points structurants pour l'architecture :

- **MCP Apps** (`io.modelcontextprotocol/ui`, spec `2026-01-26`) : une ressource `ui://…` en `text/html;profile=mcp-app`, liée à un outil par `_meta.ui.resourceUri` ; iframe sandboxée ; CSP déclarée (`connectDomains`, `resourceDomains`…) ; dialogue JSON-RPC `ui/*` (`tool-input`, `tool-result`, `tools/call`, `ui/message`, `ui/update-model-context`, `ui/open-link`, `ui/request-display-mode`) ; visibilité d'outil `model` / `app` ; modes `inline`, `fullscreen`, `pip`. Repli texte obligatoire pour les hôtes sans support. [Fait]
- Le SDK `@modelcontextprotocol/ext-apps` **2.x exige le SDK MCP 2.x et zod 4** en dépendances pairs ; le protocole filaire est inchangé depuis 1.x. Notre serveur est en SDK 1.x / zod 3. [Fait] → la partie serveur peut se faire **sans** ce SDK (quelques métadonnées et une ressource), la partie vue peut l'embarquer au build ou s'en passer (décision D5).
- **OpenAI MCP Extensions** : surcouche **propre à ChatGPT** (points d'entrée barre latérale / fil / fichier, `openai/ui` display modes, groupes et vignettes de contexte, options de `ui/message`, formulaires étendus, réglages structurés, onboarding de plugin, WebMCP). SDK TS `0.2.1` qui dépend de `@modelcontextprotocol/core ^2` et de `zod 4.4.3`. « Web » y désigne **le navigateur Work, hors ChatGPT classique**. [Fait]

## 7. Référentiel Obsidian lu

- `01 - Gouvernance/AI Platform 2 — Journal d'architecture.md` (maj 04/12/2026) : aucune décision AIP2 spécifique à Camptocamp ; règles générales applicables (Obsidian canonique, réutilisation de configurations éprouvées, pas de nouveau service sans besoin).
- `02 - Architecture/MCP Platform — architecture, sécurité et registre.md` (canonique, maj 01/12/2026) : Camptocamp = **profil public read-only, actif** ; un MCP est un adaptateur, jamais propriétaire de la donnée ni de la logique métier ; ne jamais ajouter `/mcp` automatiquement à une URL ; la découverte d'outils n'est jamais une validation suffisante.
- `Camptocamp — plugin Agent Plugins et intégration ChatGPT.md` (maj 28/08/2026).
- `06 - Journal/2026/08/2026-08-28 - Création plugin Camptocamp et déploiement.md`.
- `06 - Journal/2026/11/2026-11-14 - Vérification de version Camptocamp MCP.md`.
- `ChatGPT et Codex — skills, plugins et installation.md` (maj 27/11/2026) : skill ≠ plugin ; plugin seulement pour distribuer un bundle MCP + skills ; sur ChatGPT Web, skills appelés en mode Work.
- `03 - Décisions/` : aucune décision AIP2-0xx ne porte sur Camptocamp. AIP2-039 (interfaces sensibles) n'est pas applicable au profil public read-only.

**Dette documentaire repérée (non corrigée, notes canoniques non modifiées) :** liens `jducerf/…` vs `julien-ducerf/…` ; mention de `.codex-plugin/plugin.json` + `.app.json` comme format Desktop dans le journal du 28/08, que la doc OpenAI présente désormais comme repli de compatibilité.

## 8. Synthèse : acquis, manques, réutilisation

| Acquis réutilisables tels quels | Manques à combler | Risques |
|---|---|---|
| Client API Camptocamp typé et testé | Sortie structurée (`structuredContent` + `outputSchema`) | Divergence croissante avec l'upstream |
| `location` + normalisation FR/EN + validation de cotations (atout différenciant du fork) | URL canonique dans chaque sortie | Injection de consignes via texte contributeur (M5) |
| 43 tests verts, TypeScript strict | Champs détaillés (orientations, durée, associations, géométrie) | Publication accidentelle sous identité upstream (M10) |
| Package Agent Plugins au format portable recommandé | Transport HTTP pour le Web | Dépendance implicite au VPS pour le Web |
| Skill de qualité, prudent, orienté sécurité | Cotations ski/randonnée filtrables | Hétérogénéité réelle des surfaces ChatGPT |
| Exploitation VPS stable, publique read-only | Bundle léger à la place de `node_modules` versionné | Fonctionnalités OpenAI en évolution rapide (échéance d'origine des widgets au 15/12/2026) |
