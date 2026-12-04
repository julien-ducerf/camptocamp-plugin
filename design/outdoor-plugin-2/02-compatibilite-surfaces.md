# 02 — Compatibilité réelle par surface (veille du 4 décembre 2026)

> Règle : ce tableau ne suppose aucune parité entre surfaces. Chaque ligne indique sa source. Quand une documentation est muette, la case dit **non documenté** et le point est rangé dans les tests à faire, pas dans les capacités acquises.

## 1. Trois couches à ne pas confondre

| Couche | Nature | Qui la définit | Portée |
|---|---|---|---|
| **MCP** (outils, ressources) | Standard ouvert | modelcontextprotocol.io | tous les clients MCP |
| **MCP Apps** (`io.modelcontextprotocol/ui`) | Extension **standard** du MCP, négociée | modelcontextprotocol/ext-apps, spec `2026-01-26` | hôtes qui l'implémentent ; repli texte ailleurs |
| **OpenAI MCP Extensions** (`openai/*`) | Extensions **propriétaires** de ChatGPT au-dessus de MCP Apps | openai/mcp-extensions | ChatGPT (et Codex) uniquement, avec disparités Desktop / Web Work / iOS / Android |

Et, à côté, deux mécanismes de **distribution** : **Agent Plugins** (format portable `plugin.json` + `mcp.json` + `skills/`) et les **connecteurs distants** (une URL HTTPS saisie dans le client).

## 2. ChatGPT

### 2.1 Faits documentés

| Point | Constat | Source |
|---|---|---|
| Standard MCP Apps | « ChatGPT implements the open MCP Apps standard » ; nouvelle UI : `_meta.ui.resourceUri` + pont `ui/*`. Les alias `openai/outputTemplate`, `window.openai.*` restent pour l'existant. | [developers.openai.com/plugins/build/chatgpt-ui](https://developers.openai.com/plugins/build/chatgpt-ui.md) |
| Seul l'outil de rendu porte `resourceUri` | Les outils de données ne doivent pas porter de `resourceUri`. | idem |
| Connexion d'un MCP personnalisé | endpoint **HTTPS public** (Streamable HTTP, en général `/mcp`) ou **Secure MCP Tunnel** ; politiques de compte et d'espace de travail applicables. | [plugins/deploy/connect-chatgpt](https://developers.openai.com/plugins/deploy/connect-chatgpt) |
| Plugins avec MCP local stdio | « Desktop only » : installables uniquement depuis l'app ChatGPT Desktop, utilisables dans les fils exécutés localement ; soumission publique de MCP locaux réservée aux partenaires approuvés. | [plugins/deploy/desktop-only](https://developers.openai.com/plugins/deploy/desktop-only) |
| Format de plugin | `plugin.json` + `mcp.json` + `skills/` à la racine (« portable ») ; réglages OpenAI sous `extensions["com.openai"]` ; `.codex-plugin/plugin.json` = repli. Serveur distant : `{"type":"streamable-http","url":…}` ; auth par serveur dans `extensions["com.openai"].auth` (`none`, `oauth`, `mixed`, `api_key`). | [plugins/build/plugins](https://developers.openai.com/plugins/build/plugins) |
| Origine des widgets | Migration vers `https://mcp-endpoint-<hash>.web-sandbox.oaiusercontent.com` ; ajouter la nouvelle origine **avant le 15 décembre 2026**. Sans UI aujourd'hui, notre connecteur VPS n'est pas concerné. | [changelog 30/11/2026](https://developers.openai.com/plugins/changelog) · [widget-origin-migration](https://developers.openai.com/plugins/guides/widget-origin-migration) |
| Modes d'affichage (MCP Extensions) | ChatGPT supporte `inline` et `fullscreen`, **pas `pip`** ; `_meta["openai/ui"].availableDisplayModes` sur la ressource permet de choisir avant l'initialisation. | [openai/mcp-extensions docs/spec.md §Display Modes](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md) |
| Version Desktop minimale | `26.928.20710` pour les extensions DevDay 2026. | [docs/patterns.md](https://github.com/openai/mcp-extensions/blob/main/docs/patterns.md) |
| Skills et mode Work (notre test) | Skills appelés en mode **Work**, pas en mode **Chat** sur le Web. | Journal Obsidian 28/08/2026 |

### 2.2 Matrice OpenAI MCP Extensions (extrait de la spec officielle)

« Web » = navigateur **Work**, ChatGPT classique exclu.

| Extension | Desktop | Web (Work) | iOS | Android | Utilité pour nous |
|---|---|---|---|---|---|
| Point d'entrée global (barre latérale) | ✅ | ✅ | ✅ | ✅ | **Oui** : ouvrir « CampToCamp Explorer » sans passer par le modèle |
| Point d'entrée de fil | ✅ | ✅ | ✅ | ✅ | Peut-être (V2) |
| Point d'entrée fichier (`.gpx`…) | ✅ | ❌ | ❌ | ❌ | Non (V1) |
| Modes d'affichage de ressource | ✅ | ✅ | ✅ | ✅ | Oui |
| Onboarding de plugin | ✅ | ✅ | ✅ | ✅ | Optionnel |
| Réglages structurés | ✅ | ✅ | ✅ | ✅ | Optionnel (langue) |
| Contexte modèle étendu (groupes, titres, vignettes) | ✅ | ✅* (pas d'image) | ✅* (pas de vignette) | ✅ | **Oui** : « Itinéraires sélectionnés » |
| WebMCP | ✅ | ❌ | ❌ | ❌ | Non |
| Mentions `@` dans le composeur | ✅ | ✅ | ❌ | ❌ | V2 |
| Envoi de message étendu (`target`, `send:false`) | ✅ | ✅ | ✅* | ✅ | **Oui** : brouillon « Préparer cette sortie » sans envoi automatique |
| Formulaires étendus | ✅ | ✅* | ❌ | ❌ | Non |
| Fichiers / ouverture de fichiers locaux | ✅ | ❌ | ❌ | ❌ | Non |

### 2.3 Non documenté → à tester (hypothèses)

| Question | Hypothèse de travail | Test prévu |
|---|---|---|
| ChatGPT **classique** (mode Chat, Web) rend-il les UI MCP Apps d'un connecteur personnalisé ? | Oui pour le standard MCP Apps en mode développeur, sans les extensions `openai/*` | T-CHATGPT-1 |
| ChatGPT **Desktop** rend-il l'UI d'un serveur **stdio local** livré par plugin ? | Non documenté ; possible dans les fils locaux | T-CHATGPT-2 |
| Plans (Free/Plus/Pro/Business/Enterprise) | Mode développeur et Work soumis au plan et aux politiques d'espace de travail | Lire help.openai.com au moment du test |
| Mobile : UI d'un connecteur ajouté sur le Web | Rendu possible, contraintes de hauteur | T-MOBILE-1 |

## 3. Claude

| Point | Constat | Source |
|---|---|---|
| Surfaces qui rendent les MCP Apps | claude.ai Web, Claude Desktop, Cowork, iOS/Android (« interactive connectors… available for all users ») ; sur mobile, pas encore de panneau latéral ni d'épinglage. | [support.claude.com 13454812](https://support.claude.com/en/articles/13454812) · [blog 10/11/2026](https://claude.com/blog/interactive-connectors-full-tool) |
| Serveur **local** stdio | Rend une MCP App dans Claude Desktop s'il est déclaré dans `claude_desktop_config.json` ; `ui.domain` indisponible pour les serveurs locaux. | [Claude docs — MCP Apps getting started](https://claude.com/docs/connectors/building/mcp-apps/getting-started.md) |
| Serveur local **embarqué dans un plugin** | Ignoré par le chat (Web et Desktop) ; chargé par Cowork (session locale) et Claude Code. | [Claude docs — plugins/platform-support](https://claude.com/docs/plugins/platform-support.md) |
| Connecteur distant | Doit être joignable depuis l'infrastructure Anthropic (HTTPS public). | support.claude.com 11175166 (cité par la doc upstream) |
| CSP | Tout domaine externe bloqué par défaut ; `_meta.ui.csp` (`connectDomains`, `resourceDomains`, `baseUriDomains`) ; `frameDomains` restreint. | Claude docs MCP Apps |
| Modes | `inline`, `fullscreen`, `pip` déclarables ; inline auto-hauteur, ≤ 2 actions, ≤ 4–5 données ; carrousel 3–8 éléments. | Claude docs — design guidelines |
| Skills | Chargés dans le chat, Cowork, Claude Code. | plugins/platform-support |
| Claude Code | Rendu MCP Apps **non confirmé**. | — |

## 4. Autres clients

| Client | MCP stdio | MCP HTTP | MCP Apps | Source |
|---|---|---|---|---|
| VS Code (Copilot) | ✅ | ✅ | ✅ (annoncé janvier 2026) | README ext-apps |
| Goose, Postman, MCPJam | ✅ | ✅ | ✅ | README ext-apps |
| Cursor, Gemini CLI, Codex CLI, Mistral Vibe Code | ✅ | variable | **non documenté** → repli texte | docs upstream, README ext-apps |
| ChatGPT Web, API Gemini | ❌ | ✅ | — | docs upstream `remote-only.md` |

La matrice communautaire `modelcontextprotocol.io/extensions/client-matrix` n'a pas pu être exploitée (cases vides à la récupération) : à relire dans un navigateur avant toute communication publique.

## 5. Conséquences pour la conception

1. **Le texte reste le contrat universel.** Toute fonctionnalité doit marcher sans UI. L'UI est un plus, jamais un prérequis.
2. **Le cœur visuel suit le standard MCP Apps**, ce qui couvre ChatGPT, Claude, VS Code, Goose… avec un seul code.
3. **Les extensions OpenAI sont des métadonnées optionnelles**, ignorées ailleurs, activées par détection de capacité (`hostCapabilities.experimental["openai/…"]`), jamais par détection de l'agent utilisateur.
4. **Le Web exige un endpoint HTTPS.** Pour les tiers, c'est leur propre instance (Docker), pas le VPS de Julien.
5. **Aucune promesse « installable partout »** : la doc utilisateur présente une matrice d'installation par surface (voir [07-package-distribution.md](07-package-distribution.md)).
