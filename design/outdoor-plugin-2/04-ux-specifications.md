# 04 — Spécifications fonctionnelles et UX : CampToCamp Explorer

> Cible principale : ChatGPT (Desktop et Work), sans exclure Claude ni les autres hôtes MCP Apps. Une seule vue, plusieurs états. Données réelles uniquement ; tout champ absent est **affiché comme absent**.

## 1. Règles de contenu non négociables

1. **Rien n'est inventé.** Un champ absent s'affiche « Non renseigné sur Camptocamp » (ou disparaît d'un tableau compact avec un tiret `—` et une légende). Pas d'estimation de durée, pas de difficulté déduite.
2. **Deux temporalités distinctes et visibles :**
   - **Descriptif (historique)** : fiche itinéraire, cotations, altitudes, textes contributeurs. Bandeau neutre « Description de l'itinéraire — ne décrit pas l'état actuel ».
   - **Témoignages datés** : sorties publiées, toujours avec leur **date** et leur **ancienneté** (« il y a 6 mois »). Jamais présentées comme « conditions actuelles ».
   - **Conditions actuelles** : **non fournies** par l'outil. Encadré permanent « À vérifier avant de partir » (météo, bulletin avalanche si pertinent, accès, refuges), sans données, avec la mention explicite que l'outil ne les fournit pas.
3. **Provenance visible** : chaque écran porte « Source : camptocamp.org · consulté le JJ/MM à HH:MM » et chaque élément un lien vers sa fiche.
4. **Texte contributeur** affiché comme citation (police normale, filet gauche, mention « Texte rédigé par la communauté Camptocamp »), jamais interprété en HTML.
5. **Pas de code couleur « sûr / dangereux ».** Les cotations sont des étiquettes neutres ; la couleur sert la structure (activité, statut de donnée), pas un jugement de sécurité.
6. **Lieu interprété affiché** : « Zone : La Bérarde (waypoint 12345) », avec un marqueur « approximatif » si la correspondance n'était pas exacte.

## 2. Arborescence des écrans

```
CampToCamp Explorer  (ressource ui://camptocamp/explorer, une seule vue)
│
├── A. Explorer (plein écran ; point d'entrée global ChatGPT ou show_routes {})
│   ├── A1 Barre de recherche : Lieu · Activité · [Filtres]
│   ├── A2 Panneau de filtres contextuels (selon l'activité)
│   ├── A3 Liste de résultats (cartes) + pagination
│   └── A4 Barre de sélection (0–4 itinéraires) : Ajouter au contexte · Comparer · Préparer
│
├── B. Résultats compacts (inline ; show_routes appelé par le modèle)
│   ├── B1 Carte « résumé de recherche » (zone, filtres, total)
│   ├── B2 Carrousel 3–8 cartes itinéraire
│   └── B3 Action « Ouvrir l'Explorer » (→ plein écran)
│
├── C. Fiche itinéraire (plein écran, ou panneau latéral sur grand écran)
│   ├── C1 En-tête : titre, sommet, activités, lien Camptocamp
│   ├── C2 Chiffres clés : altitude max/min, dénivelés, orientation, durée, cotations
│   ├── C3 Descriptif (historique) : description, remarques, matériel, historique
│   ├── C4 Points de passage associés
│   ├── C5 Témoignages datés (sorties récentes, avec ancienneté)
│   ├── C6 Encadré « Conditions actuelles : à vérifier ailleurs »
│   └── C7 Actions : Ajouter au contexte · Comparer · Préparer la sortie · Ouvrir sur Camptocamp
│
├── D. Comparaison (2–4 itinéraires, plein écran)
│   ├── D1 Tableau aligné par critère (absents = —)
│   └── D2 Action « Demander une analyse » (→ ui/message)
│
└── E. États transverses : chargement · aucune donnée · erreur API · hôte sans plein écran
```

## 3. Filtres selon l'activité (contrat actuel du fork)

| Activité (libellé FR → identifiant) | Filtres disponibles **aujourd'hui** | Manques (évolution compatible proposée) |
|---|---|---|
| Alpinisme → `mountain_climbing` | cotation globale F→ABO, altitude, dénivelé, orientation | engagement, risque, équipement |
| Escalade → `rock_climbing` | cotation libre (min/max), altitude, orientation | cotation obligatoire, équipement en place (P1–P4), exposition |
| Neige, glace, mixte → `snow_ice_mixed` | cotation globale, altitude, orientation | cotation glace, mixte |
| Cascade de glace → `ice_climbing` | altitude, orientation | cotation glace |
| Randonnée → `hiking` | altitude, dénivelé, orientation | **cotation T1–T5** |
| Ski de randonnée → `skitouring` | altitude, dénivelé, orientation | **cotation Toponeige, exposition, Labande** |

Les manques sont **masqués** dans l'UI V1 (pas de faux filtre). L'ajout d'un trio optionnel `rating_system` / `rating_min` / `rating_max` au schéma de `search_routes` est une évolution **additive** qui ne casse pas le contrat (voir backlog B-07). Les filtres du fork limités à une activité restent multi-sélection.

## 4. Parcours utilisateurs principaux

### P1 — Recherche en langage naturel (le plus fréquent)
1. L'utilisateur écrit : « Des courses d'alpinisme PD à AD autour d'Ailefroide, pas trop exposées au sud. »
2. Le skill reformule en critères, appelle `search_routes` (`location`, `activities`, `global_rating_min/max`, `orientations`).
3. Si l'hôte rend les MCP Apps : le modèle appelle `show_routes` avec les mêmes critères → **carrousel inline** (B). Sinon : tableau Markdown avec liens.
4. Le modèle commente **en distinguant** ce que dit Camptocamp, ce qui manque et ce qu'il faut vérifier.

### P2 — Exploration manuelle (ChatGPT, point d'entrée global)
1. Barre latérale → **CampToCamp Explorer** (plein écran, vide).
2. Saisie du lieu, choix d'activité → filtres contextuels → `tools/call search_routes`.
3. Clic sur une carte → **fiche** (C) via `tools/call get_route`.
4. ✓ « Ajouter au contexte » → l'itinéraire rejoint le groupe **Itinéraires sélectionnés** du composeur.
5. L'utilisateur pose sa question dans le fil : l'assistant connaît la sélection.

### P3 — Comparaison
1. Sélection de 2 à 4 itinéraires (cases sur les cartes).
2. « Comparer » → tableau D (données déjà chargées ou `get_route` par élément).
3. « Demander une analyse » → `ui/message` pré-rempli (brouillon non envoyé dans ChatGPT) : « Compare ces itinéraires selon mes critères… », avec liens.
4. Le skill produit le tableau d'analyse et ses réserves.

### P4 — Préparer une sortie
1. Depuis une fiche : « Préparer la sortie ».
2. `ui/message` (brouillon) : « Aide-moi à préparer [titre](url) pour le [date à préciser], groupe de [niveau à préciser]. »
3. Le skill applique la structure en quatre blocs (Camptocamp indique / manque ou a vieilli / contrôles avant départ / décision prudente) et **demande** date, niveau et matériel s'ils manquent.
4. L'UI ne produit **aucune** checklist calculée : elle n'affiche que l'encadré générique « À vérifier ».

### P5 — Hôte sans UI (Cursor, Codex CLI…)
Même parcours P1 en texte. Aucune fonctionnalité de données ne dépend de l'UI.

## 5. Wireframes (basse fidélité)

> Dans W-A et W-B, les titres et valeurs sont des **gabarits fictifs** de mise en page (« Pic … »). W-C et W-D reprennent des données **réelles** capturées dans la documentation upstream le 05/10/2026 (itinéraires 54085, 1944775, 1618656, 1525817) ; les tirets correspondent à des champs absents de ces captures.

### W-A Explorer — Desktop (≥ 960 px, plein écran)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▲ CampToCamp Explorer                       Source : camptocamp.org · 12:41 │
├──────────────────────────────────────────────────────────────────────────────┤
│ [ Lieu : Ailefroide              ] [Alpinisme ▾] [Escalade] [Rando] [Ski] …  │
│ Zone interprétée : Ailefroide (waypoint 12345) ✓ exacte                       │
├────────────────────────┬─────────────────────────────────────────────────────┤
│ FILTRES (alpinisme)    │ 42 itinéraires · affichés 1–10        Trier : API ▾ │
│ Cotation  [PD ▾]→[AD▾] │ ┌──────────────────────────┐ ┌───────────────────┐  │
│ Altitude  [    ]→[3500]│ │☐ Pic … : Arête S          │ │☐ … : Voie normale │  │
│ Dénivelé  [    ]→[    ]│ │ Alpinisme · AD · ↑3 642 m │ │ PD+ · ↑3 100 m    │  │
│ Orientation  ◯ boussole│ │ D+ 1 200 m · Orient. S,SE │ │ D+ — · Orient. —  │  │
│ [Réinitialiser]        │ │ [Voir la fiche] [↗ c2c]   │ │ [Voir] [↗]        │  │
│                        │ └──────────────────────────┘ └───────────────────┘  │
│                        │            … 8 autres cartes · [Page suivante →]    │
├────────────────────────┴─────────────────────────────────────────────────────┤
│ 2 sélectionnés : Pic… , … │ [Ajouter au contexte] [Comparer] [Préparer…]     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### W-B Résultats inline (carte + carrousel)

```
┌───────────────────────────────────────────────────────────┐
│ Alpinisme · Ailefroide · PD→AD     42 résultats  [Ouvrir ⤢]│
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  ›        │
│ │ Arête S     │ │ Voie normale│ │ Couloir N   │           │
│ │ AD · 3 642 m│ │ PD+ · 3 100m│ │ AD- · —     │           │
│ │ D+ 1 200 m  │ │ D+ —        │ │ D+ 900 m    │           │
│ └─────────────┘ └─────────────┘ └─────────────┘           │
│ Descriptifs Camptocamp — pas les conditions du jour.      │
└───────────────────────────────────────────────────────────┘
```

### W-C Fiche itinéraire — mobile (375 px)

```
┌─────────────────────────────┐
│ ‹ Résultats        ↗ c2c    │
│ MONT POURRI                 │
│ Versant W par le Glacier    │
│ du Geay                     │
│ [Ski de rando]              │
├─────────────────────────────┤
│ ▲ 3 779 m   ▼ 2 370 m       │
│ D+ 1 425 m  Orient. NW      │
│ Toponeige 4.1 · E2 · S4/AD  │
├─────────────────────────────┤
│ ⚠ Conditions actuelles :    │
│ non fournies. À vérifier :  │
│ météo · BERA · accès…       │
├─────────────────────────────┤
│ DESCRIPTIF (historique) ▾   │
│ « Le Mont Pourri est… »     │
│ Texte communauté c2c        │
├─────────────────────────────┤
│ TÉMOIGNAGES DATÉS ▾         │
│ 26/04/2026 · il y a 7 mois  │
│ Conditions : bonnes · krok  │
├─────────────────────────────┤
│ [＋ Contexte] [Préparer]     │
└─────────────────────────────┘
```

### W-D Comparaison

```
┌───────────────────┬────────────────┬────────────────┬────────────────┐
│ Critère           │ Itinéraire 1   │ Itinéraire 2   │ Itinéraire 3   │
├───────────────────┼────────────────┼────────────────┼────────────────┤
│ Activité          │ Ski de rando   │ Ski de rando   │ Ski de rando   │
│ Altitude max      │ 2 650 m        │ 3 075 m        │ 3 355 m        │
│ Dénivelé +        │ 1 240 m        │ 1 425 m        │ 1 500 m        │
│ Toponeige         │ 4.1            │ 4.1            │ 3.1            │
│ Exposition ski    │ E1             │ —              │ E1             │
│ Labande           │ PD             │ S4             │ S3 / AD-       │
│ Orientation       │ —              │ —              │ —              │
├───────────────────┴────────────────┴────────────────┴────────────────┤
│ — = non renseigné sur Camptocamp.   [Demander une analyse à l'assistant]│
└────────────────────────────────────────────────────────────────────────┘
```

## 6. Modes d'affichage et gabarits

| Contexte | Mode | Contraintes respectées |
|---|---|---|
| Le modèle appelle `show_routes` avec des résultats | `inline` (carte + carrousel 3–8) | ≤ 2 actions, ≤ 4–5 données par carte, hauteur auto, pas de défilement interne |
| Point d'entrée global, « Ouvrir l'Explorer », fiche, comparaison | `fullscreen` | composeur toujours visible (Claude), zones sûres de ChatGPT |
| `pip` | non utilisé | non supporté par ChatGPT |
| Hôte qui refuse le plein écran | rester `inline` avec fiche dépliée en accordéon | gérer la réponse ≠ demande |

Points de rupture : **< 480 px** (une colonne, filtres en tiroir), **480–959 px** (liste une colonne + filtres repliables), **≥ 960 px** (filtres latéraux + grille 2 colonnes, fiche en panneau). Tailles de test OpenAI : 375×812, 768×1024, 1440×900.

## 7. Messages envoyés à l'assistant (gabarits)

| Action | Contenu | Notes |
|---|---|---|
| Ajouter au contexte | `Itinéraire Camptocamp sélectionné : [Titre](url) — ID 54085, ski de randonnée, Toponeige 4.1, altitude max 3779 m. Données descriptives, pas de conditions actuelles.` + `structuredContent: {selected_route_ids:[54085]}` | Remplace le contexte précédent (idempotent) |
| Comparer | `Compare ces itinéraires Camptocamp selon mes critères (à préciser) : [A](url), [B](url). Distingue les données Camptocamp, les inconnues et les vérifications à faire.` | Brouillon (`send:false`) dans ChatGPT |
| Préparer | `Aide-moi à préparer une sortie sur [Titre](url). Date prévue : à préciser. Niveau et matériel du groupe : à préciser.` | Brouillon |

## 8. Critères d'acceptation UX (extraits)

- Aucun écran n'affiche une valeur absente de la réponse MCP (test automatique : rendu de fixtures avec champs retirés → libellé « non renseigné »).
- La mention « pas les conditions du jour » est visible sans défilement dans B et C.
- Navigation complète au clavier ; contraste ≥ 4,5:1 ; cibles ≥ 44×44 px en dessous de 480 px.
- Repli texte équivalent pour chaque parcours dans un client sans MCP Apps.
