# CampToCamp Outdoor Plugin 2.0 — dossier de conception

> Branche `design/outdoor-plugin-2` · 4 décembre 2026 · **conception uniquement** : aucune modification du MCP, du plugin publié, du VPS ni d'Obsidian.

## En bref

1. **Le fork MCP est sain mais textuel.** 6 outils, 43 tests verts, atout différenciant (`location`, alias FR/EN, filtres). Il ne renvoie ni données structurées, ni URL canonique — deux prérequis pour une UI et pour le skill actuel, qui exige des liens que le MCP ne fournit pas.
2. **L'upstream a beaucoup avancé** (1.5.0 : 15 outils, HTTP, URL, balisage anti-injection) mais son `search_routes` est devenu **incompatible** avec le contrat du fork. Ni l'un ni l'autre ne produit de `structuredContent`.
3. **Le VPS exécute très probablement un build du fork du 29/07** (hypothèse forte, empreintes fournies pour vérification en lecture seule).
4. **MCP Apps est le bon socle** : un standard rendu par ChatGPT, Claude (Web, Desktop, mobile), VS Code, Goose… Les **OpenAI MCP Extensions** n'apportent que des compléments ChatGPT (barre latérale, contexte groupé, brouillons), inégalement disponibles (« Web » = mode Work, pas ChatGPT classique ; pas de `pip`).
5. **Architecture proposée** : un seul moteur MCP qui projette chaque résultat en texte (inchangé) + données structurées ; une vue HTML autonome servie par le serveur, qui ne parle qu'aux six outils existants via l'hôte (aucun accès réseau, aucune logique métier) ; un outil de rendu `show_routes` ; un adaptateur OpenAI isolé ; deux dépôts aux rôles nets.

## Mise à jour du 04/12/2026 (après arbitrages)

6. **Décisions prises** par Julien (D1–D11) et deux exigences ajoutées : sécurité des contenus contributeurs (E1) et absence d'appels API dupliqués (E2). Voir [09](09-decisions.md).
7. **Spike D5 concluant** : le SDK standard `ext-apps` 1.7.5 fonctionne avec la pile du fork (SDK MCP 1.29, zod 3), sans pont maison. E1 et E2 y sont démontrés de bout en bout, navigateur compris.
8. **Parcours détaillé** : un [storyboard en 10 étapes](parcours/README.md) montre l'écran, le modèle, les messages `ui/*`, le cache et le compteur d'appels API (3 appels pour tout le parcours principal).
9. **Dépendances** : 10 avis `npm audit` sur le fork aujourd'hui, 8 sur l'upstream 1.5.0 ; la convergence ne suffit pas, un lot d'hygiène est prévu (décisions Z1 et Z2).

## Itération v2 du 04/12/2026 (UX cartographique, direction « Cime »)

10. **Carte dès la V1 : faisable.** Les coordonnées sont déjà dans les résultats de recherche (0 appel API en plus) ; Leaflet tient dans la CSP fermée (≈ 45 Ko gzip). Fonds tranchés sous conditions (D-C1) et repli sans tuiles mesuré ; reste le test dans les hôtes réels. Voir [14](14-spike-cartographie.md) et [16](16-validation-fonds-et-hotes.md).
11. **Navigation progressive** : cartes compactes → Explorer cartographique → fiche, Comparer et Préparer accessibles partout. Voir [15](15-ux-revisee-et-impacts.md), [prototype v2](v2/prototype/index.html), [maquettes](v2/maquettes/), [storyboard v2](parcours/storyboard-v2.html).
12. **Direction « Cime »** inspirée de TrailPeak, compatible avec les règles d'interface ChatGPT (police système, lime en accent). Voir [design system](v2/design-system-cime.md).

## Sommaire

| # | Document |
|---|---|
| 1 | [Audit de l'existant](01-audit.md) |
| 2 | [Compatibilité réelle par surface](02-compatibilite-surfaces.md) |
| 3 | [Architecture cible](03-architecture-cible.md) |
| 4 | [Spécifications fonctionnelles et UX](04-ux-specifications.md) — arborescence, parcours, wireframes |
| 5 | [Design system « Topo »](05-design-system.md) |
| 6 | [Skills](06-skills.md) + [brouillon du skill restructuré](skills-draft/camptocamp/SKILL.md) |
| 7 | [Structure du package et distribution](07-package-distribution.md) — stdio vs HTTPS |
| 8 | [Feuille de route, backlog, risques, critères d'acceptation](08-feuille-de-route.md) |
| 9 | [Décisions](09-decisions.md) — arbitrages du 04/12/2026 et décisions nouvelles Z1–Z3 |
| 10 | [Sécurité des contenus contributeurs](10-securite-contenus-contributeurs.md) (E1) |
| 11 | [Aucun appel API identique inutile](11-anti-doublons-api.md) (E2) |
| 12 | [Convergence avec l'upstream 1.5.0](12-convergence-upstream.md) — lots de reprise, audit des dépendances |
| 14 | [Spike cartographique](14-spike-cartographie.md) |
| 16 | [Validation des fonds, du repli et des hôtes réels](16-validation-fonds-et-hotes.md) — kit `spikes/host-check` |
| 17 | [Recette ChatGPT par tunnel temporaire](17-recette-chatgpt.md) — préparée, tunnel non ouvert |
| 15 | [UX révisée, impacts et arbitrages (v2)](15-ux-revisee-et-impacts.md) — [prototype](v2/prototype/index.html), [maquettes](v2/maquettes/), [design system « Cime »](v2/design-system-cime.md), [storyboard v2](parcours/storyboard-v2.html) |
| 13 | [Parcours utilisateur détaillé et maquettes](parcours/README.md) — [storyboard](parcours/storyboard.html), [captures](parcours/captures/) |
| — | [Prototype interactif local](prototype/README.md) et [captures](prototype/screenshots/) |

## Réversibilité

Tout le contenu de ce dossier est nouveau et isolé sous `design/outdoor-plugin-2/` et `spikes/`. Supprimer la branche annule l'ensemble.
