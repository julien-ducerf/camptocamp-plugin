# 17 — Recette temporaire dans ChatGPT par tunnel HTTPS (préparée, **tunnel non ouvert**)

Demande de Julien (04/12/2026, 17 h) : dernier test de compatibilité dans ChatGPT avant le développement complet,
par un tunnel HTTPS temporaire depuis son Mac, sans toucher au VPS AI Platform 2 ni au MCP de production.
**Le tunnel ne sera ouvert qu'après sa validation explicite.**

## 1. Exigences actuelles de ChatGPT (sources officielles lues le 04/12/2026)

| Point | Ce qui est documenté | Source |
|---|---|---|
| Où ajouter le serveur | ChatGPT → **Plugins** → **+** → **Add custom MCP server** → URL du serveur (ou « Tunnel ») → authentification → case de risque → **Create as a plugin** → l'installer → nouvelle conversation, `@` pour le choisir | developers.openai.com/plugins/deploy/connect-chatgpt |
| Mode développeur | « You don't need to turn on Developer Mode first » : ce n'est plus le passage obligé | help.openai.com, article 12584461 |
| Formules | Business et Enterprise/Edu : MCP complet (seuls admins et propriétaires créent). **Pro : serveurs personnalisés en lecture seule** (« read/fetch »). Free, Go et Plus : **non mentionnés** | help.openai.com, article 12584461 |
| Surfaces | Ajout **sur le web uniquement** (« Can I connect custom MCP servers on mobile? No - web only »). Utilisation ensuite dans ChatGPT Desktop et mobile : **non documentée** | idem |
| Transport | « SSE and streaming HTTP », point d'accès HTTPS public, chemin `/mcp` usuel | developers.openai.com/api/docs/guides/custom-mcp-server |
| Authentification | OAuth, **aucune**, ou mixte. Sans authentification : accepté | idem |
| Interface | `_meta.ui.resourceUri`, MIME `text/html;profile=mcp-app`, CSP `resourceDomains` / `connectDomains` ; `_meta.ui.domain` exigé seulement pour publier | developers.openai.com/plugins/build/chatgpt-ui |
| Mise à jour | Plugins → la connexion → **Refresh**, puis nouvelle conversation ; l'URI de ressource sert de clé de cache | idem |
| Origine de la vue | `https://mcp-endpoint-<hash>.web-sandbox.oaiusercontent.com`, hash dérivé de l'URL exacte du serveur | idem |

Conséquence : le kit est déjà conforme côté interface (outil en lecture seule, `readOnlyHint`, MIME, CSP).
**Formule** : Julien est en Plus, non mentionné par la doc OpenAI, mais il a déjà ajouté de nombreux serveurs MCP dans ChatGPT (constat de Julien, 04/12) : son expérience prime, le test le confirmera.

## 2. Tunnel recommandé : Quick Tunnel Cloudflare

| Option | Pour | Contre | Verdict |
|---|---|---|---|
| **Quick Tunnel Cloudflare** (`cloudflared tunnel --url …`) | gratuit, **sans compte**, une commande, URL aléatoire, s'arrête avec le processus | URL publique ; **pas de SSE** ; 200 requêtes simultanées max ; aucune garantie de disponibilité ; « pour test et développement » | **recommandé** |
| Secure MCP Tunnel d'OpenAI | aucun port exposé, trafic sortant vers api.openai.com seulement | clé API Platform, `tunnel_id`, rattachement à un espace de travail ChatGPT, droits « Tunnels » : lourd pour une recette d'une heure | plus sûr, trop lourd ici |
| ngrok | connu | compte obligatoire, jeton à stocker | non |
| Protected Quick Tunnel (`--allowed-mail`) | filtrage par e-mail | exige un navigateur interactif : **bloquerait les serveurs de ChatGPT** (déduction) | non |

## 3. Adaptations du kit (faites, testées)

- `src/http.mjs` : Streamable HTTP **sans état, réponses JSON, sans SSE** (compatible Quick Tunnel), réutilise
  exactement le serveur et la vue du kit.
- Écoute sur **127.0.0.1** seulement (refus vérifié depuis une interface externe).
- Un seul chemin : `/mcp/<jeton aléatoire de 144 bits>` ; toute autre URL → 404 ; GET → 405 ; corps > 64 Ko → 413.
  Le jeton sert d'« URL secrète » : ce n'est pas une authentification, mais il empêche un passant qui tomberait
  sur l'adresse du tunnel d'appeler l'outil.
- **Arrêt automatique après 60 min** (réglable) ; journal limité à des compteurs.
- `tester-chatgpt.sh` : lance le serveur et le tunnel ensemble, affiche l'URL complète, ferme les deux à Ctrl+C ou à l'échéance.
- Vue : boutons de zoom, compteur d'interactions (glisser, zoom), contexte de l'hôte (thème, mode d'affichage,
  plateforme), thème sombre suivant l'hôte.
- Tests : `npm test` (stdio et rendu) et `node test-http.mjs` (contrat HTTP, refus, liaison locale) verts.

**Authentification** : non nécessaire pour un outil en lecture seule, sans donnée personnelle, exposé une heure.
OAuth ajouterait un serveur d'autorisation : disproportionné. L'URL secrète plus l'arrêt automatique suffisent.

## 4. Risques

| Risque | Gravité | Parade |
|---|---|---|
| URL du tunnel découverte | faible | chemin secret, outil en lecture seule, aucune donnée, arrêt auto |
| Accès à d'autres services du Mac | très faible | le tunnel ne relaie que `127.0.0.1:8787` ; le serveur ne lit qu'un fichier HTML, n'ouvre aucun autre port |
| Formule ChatGPT insuffisante | **moyenne** | vérifier avant ; à défaut, test limité à Claude Desktop (déjà fait) |
| Usage desktop/mobile du plugin non documenté | moyenne | le test le dira ; c'est justement l'objet de la recette |
| Cache de la vue côté ChatGPT | faible | Refresh + nouvelle conversation |
| Indisponibilité du Quick Tunnel | faible | relancer (nouvelle URL, donc nouveau connecteur) |
| Le tunnel reste ouvert | faible | arrêt auto, `trap` qui ferme tout, pas de service installé |

`brew install cloudflared` ajoute un binaire, **pas de service** (ne pas lancer `brew services`).

## 5. Protocole

Préparation (Mac) : `brew install cloudflared` ; kit dans `~/workspace/camptocamp-host-check/`.

1. **Après feu vert** : `./tester-chatgpt.sh` → copier l'URL `https://….trycloudflare.com/mcp/<jeton>`.
2. ChatGPT **web** : Plugins → + → Add custom MCP server → URL → « No authentication » → case de risque →
   Create as a plugin → installer.
3. Nouvelle conversation, `@` + le plugin : « Lance verifier_fonds_carte ».
4. Pour chaque surface, remplir la grille, puis cliquer « Envoyer le diagnostic » :

| Vérification | Web | Desktop macOS | Mobile |
|---|---|---|---|
| Vue affichée inline | | | |
| Plein écran (bouton) | | | |
| fr — Plan IGN v2 | | | |
| ch — swisstopo | | | |
| it — OpenTopoMap | | | |
| border / ch-edge | | | |
| fr-scan — SCAN 25 (échec attendu, exclu de la V1) | | | |
| Violations CSP dans le diagnostic | | | |
| Glisser et zoomer une carte (compteur d'interactions) | | | |
| Responsive (étroit / mobile) | | | |
| Mode sombre (thème de l'hôte) | | | |
| Diagnostic reçu dans la conversation | | | |

5. **Fermeture** : Ctrl+C (ou attendre l'échéance) → vérifier que l'URL ne répond plus → ChatGPT : Plugins →
   supprimer le plugin. Facultatif : `brew uninstall cloudflared`.

Critère de réussite : Plan IGN v2, swisstopo et OpenTopoMap visibles inline et en plein écran au moins sur le web
et le Desktop, diagnostic reçu, pas de violation CSP sur les trois domaines déclarés.
