# 08 — Feuille de route, backlog, risques et critères d'acceptation

> Mise à jour du 04/12/2026 après les arbitrages de Julien (voir [09](09-decisions.md)). Le développement fonctionnel ne démarre qu'après sa validation du [parcours](parcours/README.md). Chaque lot se fait sur une branche dédiée, par PR, sans release, publication ni déploiement.

## Repriorisation de Julien (05/12/2026, 10 h 54) — fait foi sur l'ordre ci-dessous

> « Les cartes ne sont pas prioritaires, encore moins les pays en dehors de la France. La priorité : un maximum de
> fonctions dans le MCP et des résultats dans ChatGPT avec l'UI que l'on a vue. »

| Rang | Lots | Contenu |
|---|---|---|
| 1 — fonctions MCP | B-00, B-0C, B-01, B-02, B-03, B-05, **B-25**, **B-19 avancé en V1**, **B-07 avancé en V1** | sortie structurée des 6 outils ; recherche par rayon autour d'une commune ; reprises upstream C4 (sorties `get_outings` / `outing_stats`, `lang`, capacité des refuges, zones) derrière de nouveaux noms ; filtres de cotation par système |
| 2 — résultats dans ChatGPT | B-04, B-20, B-06, B-24, B-21, B-08 | cartes inline, fiche, sélection, Comparer, Préparer, thème Cime clair/sombre, sans carte |
| V2 — carte | B-22, B-23 (France d'abord : Plan IGN v2), B-23a | carte reportée en V2 (Julien, 10 h 54) ; swisstopo et OpenTopoMap encore après ; recette ChatGPT des fonds suspendue ; le travail fait (spikes, doc 16, 17) reste disponible |
| ensuite | B-09 à B-12 | skill, bundle, docs |

## Phase 0 — Levée d'incertitudes (avant tout développement)

| ID | Spike | Livrable | Critère de sortie |
|---|---|---|---|
| S0 | Capturer des réponses **réelles** de l'API (`/routes?…`, `/routes/{id}`, `/waypoints/{id}`, `/outings/{id}`) pour 6 activités | `ui/fixtures/*.json` + note des champs disponibles en liste et en détail | Liste exacte des champs (orientations, `height_diff_up`, durées, associations, géométrie, images et leur licence) |
| S1 | « Hello MCP App » minimal (outil + ressource `ui://`, SDK 1.29, sans dépendance ajoutée) | branche de spike | Rendu vérifié dans : ChatGPT Desktop (stdio), ChatGPT Web mode développeur (HTTPS), ChatGPT Work, Claude Desktop (config stdio), claude.ai (connecteur) — tableau daté |
| S2 | ~~Pont `ui/*` : SDK `ext-apps` embarqué vs pont maison~~ | **fait le 04/12/2026** : [spike](../../spikes/mcp-apps-sdk/README.md) | ext-apps 1.7.5 retenu (D5) |
| S3 | Vérification VPS (lecture seule, par Julien) | empreintes `sha256` | fork ou upstream confirmé (voir audit §5) |

## V1 — essentielle

| ID | Lot | Dépôt | Critères d'acceptation |
|---|---|---|---|
| B-00 | Hygiène des dépendances : SDK MCP 1.x à jour, `npm audit fix` sans `--force`, zod 4 si Z1, Node ≥ 22 si Z2 | MCP | 0 avis élevé ou critique atteignable ; golden identiques |
| B-0C | Reprises upstream lot C1 (sécurité, robustesse) puis C2 | MCP | voir [12](12-convergence-upstream.md) ; golden identiques hors ajouts D3 |
| B-01 | Sortie structurée + `outputSchema` pour les 6 outils | MCP | texte **identique octet pour octet** (tests golden sur fixtures) ; schémas validés ; aucun champ absent émis |
| B-02 | URL canonique dans `structuredContent` (+ ligne texte si D3 accepte) | MCP | chaque élément porte `url` ; jamais construite pour un document inexistant |
| B-03 | `annotations` (`readOnlyHint`, `idempotentHint`, `openWorldHint`) et `title` | MCP | visibles dans `tools/list` |
| B-04 | Sécurité des contenus contributeurs, 5 couches (E1) | MCP | tests du [doc 10 §5](10-securite-contenus-contributeurs.md) verts, dont Playwright |
| B-20 | Cache court + coalescence + URL canonique ; mémo de la vue (E2) | MCP | scénarios du [doc 11 §4](11-anti-doublons-api.md) mesurés par compteur |
| B-05 | `resolved_location` avec qualité de correspondance | MCP | `first_result` signalé dans la sortie |
| B-06 | Outil `show_routes` + ressource `ui://camptocamp/explorer` (vues B, C, D) | MCP | repli texte complet ; CSP fermée ; rendu validé sur les surfaces du spike S1 |
| B-22 | Géométries dans `structuredContent` (point, `has_geom_detail`, points de passage) | MCP | aucun appel ajouté ; jamais de position estimée |
| B-23 | Explorer cartographique (Leaflet, fond automatique selon les pays Camptocamp : IGN Plan v2 / swisstopo / OpenTopoMap, CSP `resourceDomains`, Trusted Types en liste blanche, aucun proxy) | MCP | scénarios du spike carto ; repli sans carte si l'hôte refuse le domaine ; résultats toujours accessibles |
| B-23a | Validation dans les hôtes réels (kit `spikes/host-check`) — **préalable à B-23** | — | grille remplie pour Claude Desktop et ChatGPT, Desktop et mobile |
| B-24 | Thème « Cime » clair et sombre | MCP | contrastes AA vérifiés ; police système |
| B-25 | **Proposé par Julien (05/12), à arbitrer** : recherche par rayon autour d'une commune (« randonnées à 20 km de Seillonnaz, 800 m D+ max »). Géocodage de la commune → cercle → `bbox` 3857 déjà accepté par `search_routes` du fork → filtre de distance réel. Point à trancher : le géocodeur (service externe nouveau, ex. Géoplateforme IGN pour la France) | MCP | commune ambiguë signalée, jamais devinée ; rayon borné ; 1 appel Camptocamp par recherche |
| B-21 | Catalogue de libellés `fr.json`, `Intl` pour dates et nombres (D11) | MCP | aucun libellé en dur dans la vue |
| B-08 | Adaptateur OpenAI (point d'entrée global, `availableDisplayModes`, groupe de contexte, brouillon de message) | MCP | suppression du module sans régression ailleurs |
| B-09 | Skill restructuré (`references/`) | plugin | tests de déclenchement ≥ 9/10, 0/5 faux positifs |
| B-10 | Bundle unique + `SHA256SUMS` + `sync-mcp.sh` ; suppression de `node_modules` versionné | plugin | plugin fonctionnel en stdio sur macOS/Linux/Windows avec la version de Node retenue (Z2) ; taille < 2 Mo [cible] |
| B-11 | Neutraliser `publish.yml` / `server.json` sous identité upstream (D7) | MCP | aucun workflow ne peut publier sous `@olaurendeau` |
| B-12 | Docs d'installation par surface + `COMPATIBILITY.md` | plugin | chaque page testée et datée |

## V1.1 — distante (étude uniquement, D4)

| ID | Lot | Critères |
|---|---|---|
| B-13 | **Étude** du transport HTTP natif (lot C3 de l'upstream) : écart avec le `mcp-proxy` du VPS, sécurité, exploitation. **Aucune migration de production** | note d'étude ; aucun changement sur le VPS, Caddy ou systemd |
| B-14 | Guide d'auto-hébergement | un tiers déploie sans aucune référence au VPS de Julien |

## V2 — évolutions

| ID | Lot | Dépendance |
|---|---|---|
| B-07 | Filtres de cotation par système (`rating_system`, `rating_min/max`) **ajoutés** à `search_routes` | S0 |
| B-15 | Tracés (`geom_detail`), couches avancées, relief 3D | D6 révisé |
| B-16 | Photos (V1.1 : une par fiche ; V2 : galerie) | D-C2 |
| B-17 | Explorer des waypoints (refuges, sommets) | — |
| B-18 | Mentions `@` dans le composeur ChatGPT | extension `openai/mentions` |
| B-19 | Convergence upstream lot C4 (outils supplémentaires, `lang`) | D1, D11 |

## Dépendances

```
S0 ──► B-01 ──► B-02, B-04, B-05 ──► B-06 ──► B-08
S1 ──► B-06                           │
S2 ✓ ─► B-06                           └──► B-10 ──► B-12
D7 ──► B-11 ──► B-13 ──► B-14
B-01..B-06 ──► B-09
```

## Risques

| Risque | Probabilité | Impact | Mitigation |
|---|---|---|---|
| Surfaces ChatGPT hétérogènes (classique vs Work, Desktop stdio) | élevée | élevé | spike S1 avant tout ; repli texte ; matrice datée |
| API OpenAI MCP Extensions en mouvement (migration d'origine au 15/12/2026, dépréciations) | élevée | moyen | adaptateur isolé ; standard MCP Apps prioritaire |
| Divergence fork / upstream | certaine | moyen | D1 ; contribution upstream de `location` et de la sortie structurée |
| Charge sur l'API Camptocamp (bénévole) | moyenne | élevé (réputation) | pas d'appel en boucle depuis l'UI ; pagination explicite ; limite de concurrence ; contact opérateur |
| Droits sur photos et fonds de carte | moyenne | élevé | hors V1 ; validation explicite (D6) |
| Mauvaise lecture « conditions » par l'utilisateur | moyenne | élevé (sécurité) | trois temporalités visibles ; skill ; encadré permanent |
| Injection via texte contributeur | moyenne | moyen | B-04, cinq couches, tests de non-régression |
| Dépendances vulnérables (10 avis sur le fork au 04/12/2026) | certaine | variable | B-00 ; Z1 |
| Poids et maintenance du SDK `ext-apps` (vue ≈ 311 Ko) | moyenne | faible | 1.7.x en devDependency ; revoir au passage au SDK MCP 2 |

## Définition de « terminé » (toute la V1)

- Les six outils répondent comme avant pour un client texte (tests golden verts).
- L'Explorer s'affiche et fonctionne sur au moins une surface ChatGPT et une surface Claude, **réellement testées par un appel d'outil métier**, avec la date et la version des clients.
- Aucune donnée affichée n'est absente de la réponse MCP (tests de rendu sur fixtures amputées).
- Aucune dépendance de production ajoutée sans validation ; aucune URL personnelle dans le package.
- Docs d'installation à jour, `COMPATIBILITY.md` daté, CHANGELOG.
