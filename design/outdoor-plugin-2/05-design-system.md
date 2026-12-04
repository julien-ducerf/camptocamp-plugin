# 05 — (remplacé par v2/design-system-cime.md) Design system léger « Topo »

> Objectif : lisibilité au soleil comme au refuge, densité utile, cohérence avec l'hôte. Pas d'effet gratuit. Implémenté entièrement en variables CSS ; aucun framework.

## 1. Principes

1. **L'hôte d'abord.** Les couleurs de fond, de texte et la typographie viennent des variables standard MCP Apps fournies par l'hôte (`--color-background-primary`, `--color-text-primary`, `--font-sans`…). Nos jetons ne servent que de repli et pour la sémantique propre au domaine.
2. **Les chiffres sont des titres.** Altitude, dénivelé et cotation sont les éléments les plus lus : chiffres tabulaires, graisse 600, unité en petit.
3. **Le statut de la donnée se voit.** Trois statuts ont chacun un traitement visuel stable : *descriptif*, *daté*, *absent*. Un quatrième, *à vérifier ailleurs*, signale ce que l'outil ne sait pas.
4. **Aucune couleur de sécurité.** Pas de vert « facile » ni de rouge « dangereux » sur les cotations.

## 2. Jetons

### Couleurs sémantiques (repli clair / sombre)

| Jeton | Clair | Sombre | Usage |
|---|---|---|---|
| `--topo-bg` | `#FFFFFF` | `#16181C` | fond (repli de `--color-background-primary`) |
| `--topo-surface` | `#F4F5F7` | `#1F2228` | cartes, en-têtes de tableau |
| `--topo-text` | `#1B1E23` | `#ECEEF1` | texte principal |
| `--topo-text-muted` | `#5A6270` | `#A3AAB6` | libellés, unités, provenance |
| `--topo-border` | `#DADDE3` | `#343943` | filets |
| `--topo-accent` | `#1F5FAF` | `#7FB1F0` | liens, focus, sélection (bleu « glacier ») |
| `--topo-hist` | `#5A6270` | `#A3AAB6` | statut **descriptif** (filet gauche gris) |
| `--topo-dated` | `#7A5A00` sur `#FFF6D6` | `#F2D27A` sur `#3A3220` | statut **daté** (pastille d'ancienneté) |
| `--topo-missing` | `#5A6270`, italique | idem | statut **absent** |
| `--topo-verify` | `#8A3B12` sur `#FCEDE4` | `#F2B08A` sur `#3B261C` | encadré **à vérifier ailleurs** |

Les contrastes texte/fond visés sont ≥ 4,5:1 (à mesurer en implémentation).

### Couleurs d'activité (repérage seulement, jamais un niveau)

| Activité | Pastille |
|---|---|
| Alpinisme | `#6B4FA0` |
| Escalade | `#B5531F` |
| Neige, glace, mixte | `#2C7A8C` |
| Cascade de glace | `#3F86C7` |
| Randonnée | `#4D7A2E` |
| Ski de randonnée | `#1F5FAF` |

Toujours accompagnées du libellé texte (pas d'information portée par la seule couleur).

### Typographie

| Rôle | Taille / graisse | Note |
|---|---|---|
| Titre d'écran | 20 px / 600 | 18 px sous 480 px |
| Titre de carte | 15 px / 600 | 2 lignes max, ellipse |
| Chiffre clé | 17 px / 600, `font-variant-numeric: tabular-nums` | unité 12 px muted |
| Corps | 14 px / 400, interligne 1,45 | |
| Libellé / provenance | 12 px / 500 | muted |

Police : `var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)`.

### Espacements et formes

Grille de 4 px : `--s1: 4px` … `--s6: 24px`. Rayon `--radius: 8px` (cartes), `4px` (pastilles). Ombre : aucune par défaut, filet de 1 px. Cibles tactiles ≥ 44 px.

## 3. Composants

| Composant | Contenu | États |
|---|---|---|
| **RouteCard** | case de sélection, titre (préfixe sommet + nom), pastilles d'activité, 3–4 chiffres clés, cotations, lien fiche, lien c2c | défaut · survol · sélectionnée · donnée absente (`—`) |
| **KeyFigure** | icône (▲ altitude max, ▼ altitude min, ↗ D+, ◐ orientation), valeur, unité | présent · absent (« — » + `title="Non renseigné sur Camptocamp"`) |
| **RatingChips** | une pastille neutre par système : `Toponeige 4.1`, `Labande S4 / AD`, `Globale AD`… | — |
| **Compass** | rose 8 secteurs, secteurs actifs pleins | lecture · filtre (sélection multiple) |
| **SourceBar** | « Source : camptocamp.org · consulté le … » | — |
| **HistoricalBlock** | filet gauche `--topo-hist`, titre « Descriptif (historique) », citation du texte contributeur | replié · déplié |
| **DatedItem** | date, pastille d'ancienneté, note de conditions *telle que publiée*, auteur | ancienneté < 30 j · < 1 an · > 1 an (seul le libellé change) |
| **VerifyPanel** | encadré `--topo-verify` : « Conditions actuelles : non fournies par cet outil. À vérifier : … » | toujours visible sur fiche et résumé |
| **SelectionBar** | nombre sélectionné, actions | 0 (masquée) · 1 · 2–4 · >4 (bloquée, message) |
| **EmptyState / ErrorState** | message, cause (API, filtre), action « Élargir la recherche » | — |

## 4. Ton rédactionnel

- Libellés courts, verbes d'action : « Voir la fiche », « Ajouter au contexte », « Comparer », « Préparer la sortie ».
- Jamais « sûr », « facile », « praticable », « conditions bonnes » sans attribution. On écrit « Conditions notées *bonnes* par l'auteur le 26/04/2026 ».
- Les absences sont dites sobrement : « Non renseigné sur Camptocamp ».
