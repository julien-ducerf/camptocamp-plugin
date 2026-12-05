# 12 — Convergence progressive avec l'upstream 1.5.0 (D1 : A + C)

> Décision de Julien (04/12/2026) : garder le fork pour la V1 et préparer une convergence progressive avec l'upstream 1.5.0, en identifiant les correctifs de sécurité et les fonctionnalités reprenables **indépendamment**, sans casser nos contrats.
> Sources : clone de `olaurendeau/mcp-camptocamp` (tag 1.5.0, commit `d3a101c`, 152 commits depuis 1.0.3) ; `npm audit --omit=dev` lancé le 04/12/2026 sur le fork (`julien-ducerf/mcp-camptocamp@910e29b`) et sur l'upstream. Aucune modification faite.

## 1. Contrats du fork à protéger

1. Schéma d'entrée et texte de sortie des six outils (`search_routes` avec `location`, alias FR/EN et filtres multiples ; `get_route` ; `search_waypoints` ; `get_waypoint` ; outils de sorties).
2. Comportement en stdio sans configuration.
3. Node ≥ 18 (l'upstream exige Node ≥ 22 : à arbitrer séparément).

Règle : une reprise est **acceptable** si les tests golden du fork restent identiques octet pour octet, hors ajouts validés par D3 (lignes `URL:`, blocs contributeurs).

## 2. Dépendances : constat du 04/12/2026 (fait)

`npm audit --omit=dev` sur le fork : **10 avis** (2 critiques, 6 élevés, 2 modérés). Sur l'upstream 1.5.0 : **8 avis** (1 critique, 2 élevés, 5 modérés), parus après sa release. **Converger ne règle donc pas la question des dépendances** : il faut une hygiène propre au fork.

| Paquet (version résolue dans le fork) | Avis | Atteignable en stdio ? | Action proposée |
|---|---|---|---|
| `@modelcontextprotocol/sdk` 1.29.0 | GHSA-6qxp-vccf-f47h (élevé, client OAuth, < 1.31.0) | **Hypothèse : non** (le serveur n'utilise pas le client OAuth) | monter à la dernière 1.x (1.32.2 publiée le jour de l'audit), dans la plage `^1` |
| `proxy-addr`, `body-parser`, `qs`, `ip-address`, `hono`, `@hono/node-server` | critiques à modérés | **Hypothèse : non** (dépendances HTTP du SDK, inutilisées en stdio) | se règlent avec la montée du SDK ou `npm audit fix` sans `--force` ; à revérifier avant le mode HTTP (D4) |
| `cross-spawn` | critique | **Hypothèse : non** (sert au client stdio du SDK, pas au serveur) | idem |
| `fast-uri` | élevé | à vérifier (via `ajv`, validation de schémas du SDK) | idem |
| `zod` 3.25.76 | GHSA-mrhx-c7xc-m3w5 (élevé : épuisement mémoire sur des collections contraintes surdimensionnées ; corrigé en 4.6.6) | **plausible** : les entrées des outils sont validées par zod, avec des tableaux | **décision à prendre** : la correction impose zod 4, donc une montée de version majeure (et cohérente avec ext-apps). En attendant : borner la taille des tableaux et des chaînes avant validation |

Ces niveaux d'atteignabilité sont des hypothèses tirées de l'usage du code, pas d'une analyse d'exploitation. Ils concernent aussi le `node_modules` versionné dans le plugin, qui embarque ces mêmes versions.

## 3. Reprises indépendantes, par ordre de priorité

### Lot C1 — Sécurité et robustesse (V1, sans effet sur les contrats)

| Upstream | Commit | Apport | Effet sur le contrat |
|---|---|---|---|
| User-Agent + délai de 15 s par requête | `fd3ae69` | identifie le client, évite les blocages | aucun |
| Plafond de 10 Mio sur les réponses | `1148b5e` | évite la saturation mémoire | aucun |
| Identifiants bornés aux entiers sûrs | `0127efe` | refuse les ID absurdes | refus d'entrées déjà invalides |
| Échappement des requêtes renvoyées en écho (bidi, largeur nulle) | `5a1a459`, `a9ff620` | évite la tromperie visuelle | ajustement mineur du texte d'erreur |
| Repliement des marqueurs (homoglyphes, NFKC) | `4008a03` + `src/tools/text.ts` | renforce la couche 5 (doc 10) | encadré par D3 |
| Réécriture des balises Camptocamp `[img]` et `[[…]]` | `50cafa0` | lisibilité et liens canoniques | encadré par D3 |
| Ligne de repli sur un élément de liste mal formé | `3a24947` | une réponse partielle au lieu d'une erreur | aucun |
| Valeurs zéro affichées | `253667b` | affiche les valeurs 0 au lieu de les omettre (règle « null = absent, 0 = valeur ») | **correction** de sortie : à valider dans les golden |

### Lot C2 — Contrat enrichi (V1, additif)

| Upstream | Commit | Apport | Condition |
|---|---|---|---|
| URL camptocamp.org dans chaque fiche | `71fe39f` | lien canonique | même format que notre `url` structurée |
| `registerTool`, titres, annotations, `createServer()` testable | `7558747` | prérequis de MCP Apps et des tests | interne |
| Version réelle annoncée au client | `82d7539` | diagnostic | aucun |

### Lot C3 — Transport HTTP (étude D4, sans migration)

`a3fd2b9`, `c062258`, `ff975f1`, `d933c17`, `356cf05`, `1854f36`, guide `8babe67` : HTTP Streamable sur `/mcp`, jeton bearer, contrôles Host/Origin et taille de corps, plafond de concurrence vers l'API, délai de 90 s, journal d'une ligne. **Étude seulement** : documenter l'écart avec le `mcp-proxy` du VPS, sans rien changer en production.

### Lot C4 — Fonctionnalités (V2)

`lang` sur tous les outils (`edf8b4b`, `41aaf19`, D11) ; outils de sorties enrichis (`get_outings`, `outing_stats`) ; zones, livres, articles ; capacité des refuges (`5ce2d8e`). À reprendre outil par outil, derrière de **nouveaux** noms ou des paramètres optionnels.

### Ne pas reprendre en l'état

Le `search_routes` de l'upstream : son schéma a divergé (pas de `location` ni de filtres multiples). Le reprendre casserait le contrat du fork. Voie C : proposer `location` et la sortie structurée à l'upstream.

## 4. Méthode

1. Un lot = une branche du fork = une PR, avec `git cherry-pick -x` quand le commit s'applique, sinon portage manuel avec mention du commit d'origine (licence MIT, copyright Olivier Laurendeau).
2. Tests golden du fork d'abord, puis les tests upstream du commit repris.
3. `NOTICE` mis à jour à chaque reprise.
4. En parallèle (C) : ouvrir une discussion avec le mainteneur sur `location` et `structuredContent`, sans dépendre de sa réponse.

## 5. Décisions qui restent à prendre

- **Z1** : passage à zod 4 (corrige GHSA-mrhx, aligne avec ext-apps 2.x, mais montée majeure). Recommandation : oui, dans un lot dédié avant la V1, si les golden restent identiques.
- **Z2** : Node ≥ 22 comme l'upstream, ou garder ≥ 18. Node 18 et Node 20 sont en fin de vie (avril 2025 et avril 2026, calendrier officiel Node.js). Recommandation : ≥ 22 dès la V1. Impact : les utilisateurs du plugin en stdio doivent avoir Node 22 ou plus.
