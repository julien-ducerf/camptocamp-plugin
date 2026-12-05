# 15 — Proposition UX révisée, impacts et arbitrages (itération v2)

> Itération demandée par Julien le 04/12/2026 : navigation progressive inspirée de la logique de SNCF Connect dans ChatGPT (sans en copier l'interface), Explorer cartographique, direction artistique inspirée de TrailPeak. **Architecture et fonctionnalités validées inchangées.**
> Livrables : [prototype](v2/prototype/index.html) · [maquettes](v2/maquettes/) · [design system « Cime »](v2/design-system-cime.md) · [spike carto](14-spike-cartographie.md) · [storyboard v2](parcours/storyboard-v2.html).

## 1. Principe

**L'interface explore, visualise et sélectionne. L'assistant analyse, compare, contextualise et accompagne.** Chaque action de la vue qui demande un jugement (comparer, préparer) se termine par un message à l'assistant, en brouillon quand l'hôte le permet.

## 2. Navigation progressive

```
Conversation ──► Cartes compactes (inline) ──► Explorer plein écran ──► Fiche
   question        3–8 cartes, visuel,           carte + liste repliable    panneau (Desktop)
                   sélection, « Voir sur         + fiche flottante          feuille dépliée (mobile)
                   la carte »                    (Desktop) / feuille
                                                 en bas (mobile)
                                    └──────────► Comparer (2–4) ──► « Demander une analyse » ─► assistant
                                    └──────────► Préparer la sortie ─► brouillon ─► assistant ─► brief à compléter
```

| Étape | Desktop | Mobile | Appels API |
|---|---|---|---|
| Cartes compactes | carrousel de 4 cartes, visuel + altitude, D+, cotations ; case de sélection ; un clic = fiche ; une action globale « Voir sur la carte » | idem, carrousel horizontal | 0 (résultat du modèle, cache) |
| Explorer | carte plein cadre ; recherche en pilule ; puces de filtres **de l'activité** (Altitude, Dénivelé, Orientation pour le ski : rien d'inventé) ; liste repliable à gauche ; fiche flottante du repère actif ; barre de sélection dans la liste | carte plein écran ; pilule de recherche + bouton liste ; feuille en bas avec l'itinéraire actif, pagination par points (glisser = itinéraire suivant) | 0 (mêmes données) |
| Fiche | panneau à droite, la carte se recentre sur l'itinéraire et affiche ses points de passage réels | la feuille se déplie en plein écran ; « Carte » pour revenir | 1 par fiche, une seule fois (cache + mémo) |
| Comparer | mini-carte des itinéraires comparés + colonnes alignées, barres pour altitude et D+, « — » pour l'absent | colonnes en défilement horizontal | 0 |
| Préparer | brouillon → assistant (4 blocs) → **brief à compléter** inline (date, groupe) qui renvoie un message mis à jour | idem | 0 |

Retour à la conversation : bouton fermer de l'hôte ; la sélection et le contexte sont conservés (état de vue + `ui/update-model-context`).

## 3. Comparer et Préparer, partout de la même façon

| Depuis | Comparer | Préparer la sortie |
|---|---|---|
| Cartes compactes | via la sélection (pastille dans le composeur) puis question à l'assistant ; l'Explorer en un clic | idem |
| Liste de l'Explorer | barre « n sélectionnés · Comparer · Préparer » | idem |
| Carte (fiche flottante / feuille mobile) | « Sélectionner » puis barre | « Voir la fiche » puis action |
| Fiche | bouton « Comparer » (ajoute l'itinéraire à la sélection) | bouton principal lime « Préparer la sortie » |
| Comparaison | — | « Demander une analyse à l'assistant » |

Sélection : 1 à 4 itinéraires, partagée entre toutes les vues, transmise au modèle **sans texte contributeur**.

## 4. Règles inchangées, vérifiées dans les maquettes

Provenance et heure de consultation visibles ; « Descriptifs, pas les conditions du jour » sur chaque vue ; encadré « Conditions actuelles : non fournies » sur chaque fiche ; texte communautaire en citation étiquetée ; « — » / « Non renseigné » pour l'absent ; aucune position estimée (« Pas de position sur Camptocamp ») ; aucun tracé dessiné ; aucun appel déclenché par un déplacement de carte.

Écart volontaire : pas de « Rechercher dans cette zone » en V1 (le fork ne filtre pas par emprise et chaque déplacement deviendrait un appel API) — voir D-C3.

## 5. Impacts

### Architecture

| Élément | Changement |
|---|---|
| `search_routes`, `get_route` | `structuredContent` enrichi de `geometry` (point 3857 converti en lat/lng), `has_geom_detail`, points de passage avec coordonnées. **Aucun appel ajouté**, schéma d'entrée inchangé, texte inchangé |
| Ressource `ui://camptocamp/explorer` | `_meta.ui.csp.resourceDomains` = domaines du ou des fonds retenus (D-C1). `connectDomains` reste vide |
| Vue | Leaflet embarqué ; politique Trusted Types `default` en liste blanche (spike) ; attribution en `textContent` |
| `show_routes` | inchangé ; demande le plein écran à l'ouverture de l'Explorer seulement sur action de l'utilisateur |
| Thème | jetons « Cime » + variables de l'hôte ; mode sombre suivi |

### Performances

| Mesure | v1 | v2 |
|---|---|---|
| Vue (gzip) | ≈ 66 Ko | ≈ 115 Ko (estimé : ext-apps + Leaflet + styles) |
| Appels API Camptocamp, parcours principal | 3 | **3** (inchangé) |
| Requêtes de tuiles | 0 | 20–27 à l'ouverture, 24–36 par zoom (mesuré), servies par le fournisseur du fond, cache navigateur |

### Distribution

- Les domaines de tuiles deviennent une **déclaration publique** de la ressource (revue ChatGPT, CSP figée par l'hôte) : à lister dans `COMPATIBILITY.md` et `NOTICE.md` avec leurs attributions.
- Un hôte qui refuse les domaines externes affiche la liste et un fond neutre « Carte indisponible dans cet hôte » : le parcours reste complet.
- Leaflet (BSD-2) est du code livré à l'utilisateur dans la vue : c'est une **dépendance embarquée**, à valider (D-C4), même si elle n'entre que dans la chaîne de build.

## 6. Arbitrages à prendre avant le développement de l'interface

> **Tranché par Julien le 04/12/2026 (16 h 28)** : D-C1 accord conditionnel, D-C2, D-C4 et D-A1 validés, D-C3 en V1.1. Détail dans [09](09-decisions.md) et [16](16-validation-fonds-et-hotes.md).

| # | Question | Recommandation |
|---|---|---|
| **D-C1** | Fond de carte | IGN (France) + swisstopo (Suisse) + OpenTopoMap ailleurs si ses conditions le permettent ; OSM standard écarté (Referer absent depuis la vue sandboxée). Prérequis : lire le catalogue IGN et les conditions OpenTopoMap |
| **D-C2** | Photos | V1 sans photo (visuel de marque) ; V1.1 une photo par fiche après confirmation de la règle d'attribution avec Camptocamp |
| **D-C3** | « Rechercher dans cette zone » | V1.1, avec un bouton explicite (un clic = un appel), si un filtre d'emprise est ajouté au fork |
| **D-C4** | Leaflet dans la vue | valider l'ajout (BSD-2, ≈ 43 Ko gzip, sans dépendance) |
| **D-A1** | Identité vs règles ChatGPT | rester compatible (police système, lime en accent) pour un seul design partout ; une variante plus marquée n'aurait de sens que hors publication |
