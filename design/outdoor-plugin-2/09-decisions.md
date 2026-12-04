# 09 — Décisions

> **Arbitrages de Julien du 04/12/2026.** Le tableau ci-dessous fait foi ; l'analyse d'origine de chaque décision est conservée plus bas pour mémoire.

| # | Sujet | Décision | Conséquence immédiate | Document |
|---|---|---|---|---|
| D1 | Base du moteur | **A + C** : fork pour la V1, convergence progressive avec l'upstream 1.5.0 | lots de reprise C1–C4 sans casser les contrats ; discussion upstream sur `location` | [12](12-convergence-upstream.md) |
| D2 | Dépôts | **O2** : deux dépôts, vue MCP App dans le dépôt MCP | — | [07](07-package-distribution.md) |
| D3 | Ajouts dans la sortie texte | **Accepté** : URL canoniques et balisage des contenus contributeurs, avec tests de non-régression | tests golden hors ajouts | [10](10-securite-contenus-contributeurs.md) |
| D4 | Transport HTTP | **Reporté** : transport VPS actuel conservé ; HTTP natif étudié pour une distribution future, **sans migration de production** | lot C3 = étude | [12](12-convergence-upstream.md) |
| D5 | Pont MCP Apps | **SDK standard** si compatible et simple → **spike concluant** : `ext-apps` 1.7.5 (SDK MCP 1.29, zod 3), en devDependency | vue ≈ 311 Ko (≈ 66 Ko gzip) | [spike](../../spikes/mcp-apps-sdk/README.md) |
| D6 | Photos, cartographie | **V2** | CSP V1 sans image externe | — |
| D7 | Identité de publication | **Propre au fork**, mais aucun déploiement ni publication pour l'instant | B-11 neutralise la publication sous l'identité upstream | — |
| D8 | Skills | **Un seul skill structuré avec références** | — | [06](06-skills.md) |
| D9 | Instance publique VPS | **Validée** : instance personnelle, jamais annoncée dans le package | — | — |
| D10 | Conditions actuelles | **Validée** : aucune source de conditions en V1 | encadré « à vérifier » permanent | — |
| D11 | Langue | **Français en V1, internationalisation anticipée** | libellés de la vue dans un catalogue unique (`fr.json`), dates et nombres via `Intl`, aucun texte en dur ; `lang` optionnel repris de l'upstream en V2 | — |

Exigences ajoutées le même jour :

- **E1** — Sécuriser le traitement et le rendu des contenus contributeurs, sans s'en remettre aux délimiteurs → [10](10-securite-contenus-contributeurs.md), démontré dans le spike.
- **E2** — Pas d'appels identiques inutiles à l'API lors des échanges modèle ↔ UI → [11](11-anti-doublons-api.md), mesuré dans le spike.

## Décisions techniques du 04/12/2026 (après-midi)

| # | Sujet | Décision de Julien |
|---|---|---|
| Z1 | zod 4 | **Validé** : lot isolé, tests de non-régression, contrôle des dépendances |
| Z2 | Node.js | **≥ 22** pour la V1 et la distribution |
| Z3 | Cache | **Validé pour expérimentation** : recherche 5 min, fiches 15 min, LRU 200, coalescence, erreurs jamais en cache ; calibration sur API réelle |
| D6 | Photos et cartographie | **Révisé** : carte étudiée dès la V1 (spike [14](14-spike-cartographie.md)) ; tracés, couches avancées et 3D restent en V2 |
| — | Direction artistique | **Inspiration TrailPeak**, navigation progressive inspirée de SNCF Connect, sans copie ([15](15-ux-revisee-et-impacts.md), [Cime](v2/design-system-cime.md)) |

## Arbitrages ouverts avant le développement de l'interface

| # | Question | Recommandation | Détail |
|---|---|---|---|
| D-C1 | Fond de carte | IGN (France) + swisstopo (Suisse) + OpenTopoMap ailleurs si ses conditions le permettent ; pas d'OSM standard | [14 §2](14-spike-cartographie.md) |
| D-C2 | Photos | V1 sans photo (visuel de marque) ; V1.1 une photo par fiche après confirmation de l'attribution | [14 §6](14-spike-cartographie.md) |
| D-C3 | « Rechercher dans cette zone » | V1.1, bouton explicite, si filtre d'emprise ajouté au fork | [15 §4](15-ux-revisee-et-impacts.md) |
| D-C4 | Leaflet embarqué dans la vue | valider (BSD-2, ≈ 43 Ko gzip, sans dépendance) | [14 §3](14-spike-cartographie.md) |
| D-A1 | Identité vs règles d'interface ChatGPT | rester compatible (police système, lime en accent) : un seul design partout | [Cime §1](v2/design-system-cime.md) |

---

# Annexe — analyse d'origine soumise le 04/12/2026

> Chaque décision porte une recommandation, ses impacts à long terme et ce qu'elle engage. Rien n'est appliqué.

## D1 — Base du moteur MCP : fork actuel ou upstream 1.5.0 ?

| Option | Impact à long terme |
|---|---|
| **A. Rester sur le fork (`1.0.3` + filtres) et y ajouter la sortie structurée** *(recommandé pour la V1)* | Contrats des six outils préservés ; travail limité ; mais l'écart avec l'upstream (15 outils, HTTP, `lang`, URL, balisage) se creuse et devra être rattrapé ou assumé. |
| B. Repartir de l'upstream `1.5.0` et réimplanter `location`, les alias et les filtres multiples | Récupère beaucoup de valeur (sécurité, HTTP, couverture) ; **casse** le contrat actuel de `search_routes` sauf à maintenir une variante divergente lourde. |
| C. Proposer `location` et la sortie structurée à l'upstream, puis dépendre de lui | Le plus durable et le plus ouvert ; dépend du mainteneur et de son calendrier ; contrats du fork non garantis. |

**Recommandation :** A pour la V1, **en concevant la sortie structurée comme un module isolé et proposable upstream**, et ouvrir en parallèle une discussion avec Olivier Laurendeau (C). Réexaminer B/C à la V2. **Engage** : maintenir un fork actif.

## D2 — Organisation des dépôts

**Recommandation : O2** (deux dépôts aux rôles nets, synchronisation par release + empreinte). La vue MCP App vit dans le dépôt MCP. Pas de fusion.
**Impact :** séparation claire moteur / distribution ; deux numéros de version à suivre via `COMPATIBILITY.md`. Une fusion ultérieure reste possible ; l'inverse est plus coûteux.

## D3 — Ajouts compatibles dans la sortie **texte**

Ajouter une ligne `URL:` et des marqueurs autour du texte contributeur change le texte, sans changer le schéma d'entrée.

| Option | Impact |
|---|---|
| Texte strictement figé ; URL et balisage seulement en `structuredContent` | contrat maximal, mais le skill reste sans lien dans les clients qui ignorent `structuredContent` |
| **Ajout de lignes, sans retrait ni reformulation** *(recommandé)* | les clients texte gagnent les liens et la protection contre l'injection ; un client qui parserait le texte à la ligne près pourrait être surpris (aucun connu) |

## D4 — Transport HTTP

| Option | Impact |
|---|---|
| Garder `mcp-proxy` Python devant le stdio sur le VPS | rien à changer pour Julien ; **aucune** solution distante pour les tiers |
| **Porter le module HTTP de l'upstream (MIT) dans le fork** *(recommandé, V1.1)* | image Docker autonome pour tous ; possibilité future de retirer `mcp-proxy` du VPS (décision d'exploitation distincte, hors de ce chantier) |

## D5 — Pont MCP Apps côté vue

SDK `@modelcontextprotocol/ext-apps` embarqué au build (devDependency) **ou** pont maison minimal. **Recommandation : décider après le spike S2**, avec une préférence pour le SDK si le poids reste raisonnable, parce qu'il suit la spec. **Impact :** le SDK 2.x tire le SDK MCP 2.x et zod 4 dans la chaîne de build (pas en production serveur).

## D6 — Photos et cartographie

**Recommandation : exclues de la V1.** En V2, seulement après vérification de la licence de chaque image (les images Camptocamp ont des licences propres) et du fond de carte (OSM/OpenTopoMap avec attribution ; jamais des tuiles nécessitant une clé). **Impact :** V1 plus pauvre visuellement, mais aucune exposition juridique ni ouverture de CSP.

## D7 — Identité de publication du fork

`server.json`, `Dockerfile`, `publish.yml` désignent l'upstream.
**Recommandation :** désactiver la publication automatique dans le fork, puis choisir une identité propre si une distribution npm/GHCR est voulue (par exemple `@julien-ducerf/mcp-camptocamp`, `ghcr.io/julien-ducerf/mcp-camptocamp`, `io.github.julien-ducerf/mcp-camptocamp`). **Impact :** clarté pour les utilisateurs et respect de l'upstream ; un nom à maintenir.

## D8 — Nombre de skills

**Recommandation :** un skill restructuré avec `references/` ; skill d'onboarding OpenAI seulement en cas de publication ChatGPT. **Impact :** une seule source pour les règles de sécurité.

## D9 — Instance publique sur le VPS

Le VPS expose aujourd'hui un MCP public sans authentification.
**Recommandation :** ne **jamais** l'annoncer comme endpoint communautaire dans le package ; le conserver comme instance personnelle. Si l'UI est ajoutée à cette instance, traiter la migration d'origine des widgets ChatGPT. **Impact :** pas de charge ni de responsabilité envers des tiers.

## D10 — Conditions actuelles

**Recommandation :** aucune source de conditions (météo, nivologie) en V1 ; l'UI et le skill orientent vers les sources officielles. Le MCP météo AIP2 a été retiré le 13/11/2026 et n'est pas à réintroduire pour ce chantier. **Impact :** périmètre maîtrisé ; l'utilisateur garde la responsabilité de la vérification, explicitement.

## D11 — Langue

FR seulement en V1 (le fork code `lang=fr`). L'ajout d'un `lang` optionnel est compatible et pourra suivre l'upstream. **Impact :** audience francophone d'abord.

## Points à confirmer par Julien (faits manquants)

1. Résultat des empreintes `sha256` sur le VPS (audit §5).
2. Le compte `jducerf` est-il un ancien nom de `julien-ducerf` (liens des notes et README) ?
3. Plan ChatGPT et espaces de travail disponibles pour les tests (mode développeur, Work).
4. Souhait ou non de publier un jour dans le répertoire public OpenAI ou Anthropic (impose un MCP distant et une revue).
