# CampToCamp Outdoor Plugin 2.0 — dossier de conception

> Branche `design/outdoor-plugin-2` · 4 décembre 2026 · **conception uniquement** : aucune modification du MCP, du plugin publié, du VPS ni d'Obsidian.

## En bref

1. **Le fork MCP est sain mais textuel.** 6 outils, 43 tests verts, atout différenciant (`location`, alias FR/EN, filtres). Il ne renvoie ni données structurées, ni URL canonique — deux prérequis pour une UI et pour le skill actuel, qui exige des liens que le MCP ne fournit pas.
2. **L'upstream a beaucoup avancé** (1.5.0 : 15 outils, HTTP, URL, balisage anti-injection) mais son `search_routes` est devenu **incompatible** avec le contrat du fork. Ni l'un ni l'autre ne produit de `structuredContent`.
3. **Le VPS exécute très probablement un build du fork du 29/07** (hypothèse forte, empreintes fournies pour vérification en lecture seule).
4. **MCP Apps est le bon socle** : un standard rendu par ChatGPT, Claude (Web, Desktop, mobile), VS Code, Goose… Les **OpenAI MCP Extensions** n'apportent que des compléments ChatGPT (barre latérale, contexte groupé, brouillons), inégalement disponibles (« Web » = mode Work, pas ChatGPT classique ; pas de `pip`).
5. **Architecture proposée** : un seul moteur MCP qui projette chaque résultat en texte (inchangé) + données structurées ; une vue HTML autonome servie par le serveur, qui ne parle qu'aux six outils existants via l'hôte (aucun accès réseau, aucune logique métier) ; un outil de rendu `show_routes` ; un adaptateur OpenAI isolé ; deux dépôts aux rôles nets.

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
| 9 | [Décisions à soumettre à Julien](09-decisions.md) |
| — | [Prototype interactif local](prototype/README.md) et [captures](prototype/screenshots/) |

## Réversibilité

Tout le contenu de ce dossier est nouveau et isolé sous `design/outdoor-plugin-2/`. Supprimer la branche annule l'ensemble.
