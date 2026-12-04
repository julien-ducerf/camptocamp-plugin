# 07 — Structure du package et distribution

## 1. Structure proposée des deux dépôts (option O2)

### `mcp-camptocamp` — le moteur (lignée du fork conservée)

```
mcp-camptocamp/
├── src/
│   ├── index.ts                 # point d'entrée : choisit stdio ou http (variable MCP_TRANSPORT)
│   ├── server.ts                # createServer() : enregistre outils + ressource UI (nouveau, extrait d'index.ts)
│   ├── api/camptocamp.ts        # existant
│   ├── converters/routes.ts     # existant
│   ├── tools/                   # existant : 6 handlers ; renvoient { data, text }
│   ├── structured/              # nouveau : types, outputSchema (zod), mapping API → données, urls.ts
│   ├── ui/
│   │   ├── resource.ts          # ui://camptocamp/explorer : lit dist/ui/explorer.html, CSP fermée
│   │   ├── show-routes.ts       # outil de rendu (réutilise les handlers)
│   │   └── openai.ts            # clés openai/* uniquement (isolées)
│   └── transports/http.ts       # option D4
├── ui/                          # source de la vue (TS + CSS, sans framework)
│   ├── main.ts  bridge.ts  views/  components/  styles/topo.css
│   └── fixtures/                # réponses réelles capturées (tests de rendu)
├── tests/                       # existants + golden texte + schémas + rendu UI
├── scripts/build-ui.mjs         # esbuild → dist/ui/explorer.html autonome
├── Dockerfile  server.json  package.json
└── docs/                        # outils, sortie structurée, auto-hébergement
```

Dépendances de **production** inchangées : `@modelcontextprotocol/sdk` (1.x) et `zod` (3.x). Ajouts **de développement** uniquement : `esbuild` ; éventuellement `@modelcontextprotocol/ext-apps` (D5), embarqué dans le HTML au build.

### `camptocamp-plugin` — la distribution

```
camptocamp-plugin/
├── plugin.json                  # Agent Plugins + extensions["com.openai"] (interface, onboarding optionnel)
├── mcp.json                     # serveur stdio embarqué
├── mcp.remote.example.json      # exemple d'entrée streamable-http (URL à remplacer, aucune URL réelle)
├── skills/camptocamp/           # skill restructuré (+ references/)
├── server/
│   ├── camptocamp-mcp.mjs       # bundle unique (serveur + UI inline), remplace mcp/dist + node_modules
│   ├── SHA256SUMS               # empreintes vérifiées par scripts/sync-mcp
│   └── NOTICE.md                # provenance, licences tierces
├── assets/  icon.svg  logo.png
├── docs/install/                # une page par surface (voir §3)
├── scripts/sync-mcp.sh          # récupère le bundle d'une release taguée du moteur et vérifie l'empreinte
├── CHANGELOG.md  COMPATIBILITY.md   # version plugin ↔ version moteur ↔ surfaces testées
└── LICENSE
```

Exemple de manifeste cible (brouillon, non appliqué) :

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "camptocamp",
  "version": "0.3.0",
  "description": "Explorer read-only Camptocamp routes, summits, huts and trip reports, with an optional interactive explorer.",
  "author": { "name": "Julien Ducerf" },
  "repository": "https://github.com/julien-ducerf/camptocamp-plugin",
  "license": "MIT",
  "keywords": ["camptocamp", "mountain", "routes", "mcp", "mcp-apps", "read-only"],
  "extensions": {
    "com.openai": {
      "interface": {
        "displayName": "CampToCamp Explorer",
        "shortDescription": "Itinéraires de montagne Camptocamp, en lecture seule",
        "category": "Lifestyle",
        "capabilities": ["Interactive", "Read"],
        "defaultPrompt": ["@CampToCamp Explorer trouve des courses PD autour d'Ailefroide"],
        "logo": "./assets/icon.svg",
        "composerIcon": "./assets/icon.svg"
      }
    }
  }
}
```

> Les clés `interface.*` reprennent la documentation OpenAI consultée le 04/12/2026 ; la valeur de `category` est à choisir dans la liste officielle au moment de l'implémentation.

## 2. Mécanismes par écosystème

| Mécanisme | Ce qu'il transporte | Où il s'applique | Ce qu'il ne fait pas |
|---|---|---|---|
| **Agent Plugins** (`plugin.json`, `mcp.json`, `skills/`) | skills + déclaration de serveurs MCP (stdio ou distants) | clients compatibles (ChatGPT/Codex Desktop, Claude plugins, Codex CLI…) | ne fournit pas d'endpoint HTTPS ; un serveur stdio embarqué est ignoré par les surfaces Web |
| **MCP Apps** | une ressource `ui://` + liaison outil ↔ UI | tout hôte compatible, quel que soit le mode d'installation du serveur | ne distribue rien : c'est une capacité **du serveur** |
| **OpenAI MCP Extensions** | métadonnées `openai/*` (points d'entrée, contexte groupé, brouillons…) | ChatGPT (Desktop, Work Web, mobiles selon la matrice) | n'a aucun effet ailleurs |
| **ChatGPT Desktop** | plugin local (stdio) **ou** serveur distant | fils locaux pour le stdio | — |
| **ChatGPT Web / Work** | serveur **distant** HTTPS (ou Secure MCP Tunnel) ; skill importé séparément ou via plugin publié | mode Work pour les skills (notre test) | ne lance pas de serveur local |
| **Claude Desktop** | `claude_desktop_config.json` (stdio, rend les MCP Apps) ou connecteur distant | — | plugin à MCP local ignoré dans le chat |
| **claude.ai, mobile** | connecteur personnalisé **distant** | — | pas de stdio |
| **Claude Code, Cowork local** | plugin (skills + stdio) | — | rendu MCP Apps non confirmé dans Claude Code |
| **Autres clients MCP** | stdio ou HTTP selon le client | — | UI non garantie |

## 3. Installation locale stdio vs intégration distante HTTPS

| | **Local stdio** | **Distant HTTPS (Streamable HTTP)** |
|---|---|---|
| Qui lance le serveur | le client, sur la machine de l'utilisateur | un hébergement (Docker sur un VPS, PaaS…) |
| Prérequis utilisateur | Node.js ≥ 18 (≥ 22 si alignement upstream) | une URL et, si privé, un jeton |
| Réseau | sortant vers `api.camptocamp.org` depuis le poste | sortant depuis l'hébergeur ; entrant HTTPS public |
| Surfaces | ChatGPT/Codex Desktop, Claude Desktop (config), Claude Code, Cowork local, Cursor, Gemini CLI… | ChatGPT Web/Work, claude.ai, apps mobiles, Desktop aussi |
| UI MCP Apps | oui si l'hôte la rend (Claude Desktop : oui ; ChatGPT Desktop stdio : à tester) | oui si l'hôte la rend |
| Sécurité | aucun port ouvert | TLS obligatoire ; profil public read-only **ou** jeton ; limitation de débit vers l'API ; journaux sans arguments |
| Coût d'exploitation | nul | un service à maintenir |
| Dépendance au VPS de Julien | aucune | **aucune** pour les tiers : chacun héberge sa copie |

Le registre MCP Platform impose, pour l'instance de Julien, la chaîne Internet → Caddy → backend local et la règle « ne jamais ajouter `/mcp` automatiquement » : la doc d'installation donnera l'URL **exacte** à saisir pour chaque client.

## 4. Pages d'installation à produire (V1)

1. `chatgpt-desktop.md` — plugin local (stdio) ; version Desktop minimale ; limites des fils locaux.
2. `chatgpt-web-work.md` — héberger son instance, ajouter « Custom MCP server », importer le skill, mode Work.
3. `claude.md` — Desktop (config stdio), claude.ai/mobile (connecteur distant), Claude Code / Cowork (plugin).
4. `autres-clients.md` — Cursor, Codex CLI, Gemini CLI, VS Code : stdio, UI selon l'hôte.
5. `auto-hebergement.md` — Docker, variables, reverse proxy, vérification réelle par appel d'outil (et non par simple découverte).
6. `COMPATIBILITY.md` — matrice testée, datée, avec version de chaque client.
