# 14 — Spike cartographique : une carte à repères est-elle faisable en V1 ?

> Demande de Julien (04/12/2026) : étudier sérieusement la carte dès la V1. Spike limité, isolé (`spikes/carto/`), sans toucher au MCP ni à la production.
> **Réponse courte : oui pour une carte à repères fiables**, sans appel API supplémentaire, avec Leaflet embarqué (~45 Ko gzip). **Un seul point bloque la mise en service : le choix du fond de carte** (licences et conditions d'usage à confirmer, voir D-C1).

## 1. Coordonnées et géométries Camptocamp (fait, API consultée le 04/12/2026)

| Donnée | Où | Format | Constat |
|---|---|---|---|
| Point de l'itinéraire | **liste** (`GET /routes?…`) et fiche, `geometry.geom` | GeoJSON Point sérialisé, **EPSG:3857** (inféré de l'ordre de grandeur, non documenté dans la réponse) | présent sur les 4 itinéraires de la liste consultée et sur les 4 fiches du parcours |
| Indicateur de tracé | liste, `has_geom_detail` | booléen | permet d'annoncer « tracé disponible » sans le charger |
| Tracé | fiche, `geometry.geom_detail` | MultiLineString `[x, y, z, t]` (t ressemble à un horodatage Unix) | présent pour 54085 (Mont Pourri), `null` pour les trois autres |
| Points de passage associés | fiche, `associations.waypoints[].geometry.geom` | Point 3857 + `waypoint_type`, `elevation` | sommet, refuge, accès : 1 à 4 par itinéraire |
| Images | fiche, `associations.images[]` | `filename`, `image_type`, `licence` | 1944775 : 2 images `collaborative`, `CC-BY-SA-3.0`, **auteur `null`** dans l'association ; 54085 : 1 schéma SVG ; 1618656 et 1525817 : aucune |

Points d'attention :

- **Sémantique du point d'itinéraire non documentée.** Pour 1944775 et 1525817 il coïncide avec le sommet ; pour 54085 il en est à environ 4 km. L'interface l'appelle donc « point de l'itinéraire », jamais « départ » ni « sommet ».
- **Le fork ignore aujourd'hui `geometry`.** Il faut l'ajouter au `structuredContent` de `search_routes` et `get_route` (lot B-01 étendu). Aucun nouvel appel : la donnée est déjà dans les réponses.
- La recherche « Vanoise » du jour (total 23) ne renvoie pas les mêmes itinéraires que la capture du 05/10/2026 (total 54) utilisée dans les maquettes ; les maquettes gardent la capture, qui reste réelle.

## 2. Fonds topographiques : ce qui est vérifié

> Complété le 04/12/2026 (fin d'après-midi) par [16 — Validation des fonds, du repli et des hôtes réels](16-validation-fonds-et-hotes.md), qui fait foi pour les couches exactes et les attributions.

| Source | Clé | Couverture | Topographique | Conditions lues | Statut |
|---|---|---|---|---|---|
| **IGN Géoplateforme** (`data.geopf.fr/wmts`) | aucune dans la doc officielle | France (hypothèse, non lue) | SCAN 25 : oui ; Plan IGN : estompage du relief à confirmer | WMTS **exclu des limites de débit** (cartes.gouv.fr, page du 07/08/2026) ; CGU : licence choisie par le fournisseur, **à défaut Etalab 2.0** | identifiants de couches et licence par couche **non confirmés** (catalogue non lu) |
| **OSM standard** (`tile.openstreetmap.org`) | non | monde | non (plan routier) | attribution visible ; pas de préchargement ; **les navigateurs doivent envoyer un Referer valide** ; accès retirable sans préavis | voir §4 : le Referer pose problème |
| **OpenTopoMap** | non | monde (Europe surtout) | oui | page « about » illisible pendant le spike ; licence CC-BY-SA à **confirmer** | non vérifié |
| **swisstopo** (`wmts.geo.admin.ch`) | non | Suisse | oui | gratuit, « fair use » (≈ 20 000 utilisateurs/jour), attribution « © Données : swisstopo » | vérifié (CGU 2025), couverture limitée |
| **OpenFreeMap** | non | monde | non (vectoriel sans relief) | attribution obligatoire, sans limite annoncée | demanderait MapLibre (lourd), écarté |
| Fonds à clé (MapTiler, Mapbox, Thunderforest…) | oui | — | — | une clé dans une vue publique est une clé publique | **exclus** |

**Recommandation (D-C1)** : IGN Plan (France) par défaut, swisstopo en Suisse, OpenTopoMap ailleurs **si** ses conditions le permettent, chaque fond avec son attribution visible. Le sélecteur de fond suit la zone de recherche, pas l'utilisateur. Avant développement : confirmer les identifiants et licences IGN dans le catalogue cartes.gouv.fr et les conditions OpenTopoMap (action simple, quelques pages à lire).

## 3. Bibliothèque : Leaflet 1.9.4

| Option | Poids mesuré | Licence | Avis |
|---|---|---|---|
| **Leaflet 1.9.4** | JS 147 Ko (**42,7 Ko gzip**) + CSS 3,5 Ko gzip ; vue du spike complète : 154 Ko (**45 Ko gzip**) | BSD-2 | stable, sans dépendance, tactile correct ; retenu |
| MapLibre GL | ≈ 800 Ko, WebGL, workers `blob:` | BSD-3 | trop lourd, CSP plus ouverte, inutile sans vectoriel |
| Carte maison (tuiles + repères) | quelques Ko | — | possible, mais gestes tactiles et accessibilité à maintenir nous-mêmes |

Leaflet s'ajoute au SDK ext-apps (≈ 66 Ko gzip) : vue complète estimée à **≈ 115 Ko gzip**, servie une fois par session de l'hôte.

## 4. MCP Apps, CSP et sandbox (mesuré)

Montage du spike : vue dans une iframe `sandbox="allow-scripts"` chargée en `srcdoc`, CSP dérivée de `_meta.ui.csp.resourceDomains = [origine des tuiles]` comme l'impose la spec (`resourceDomains` → `img-src`… ; l'hôte peut restreindre, jamais élargir).

| Vérification | Résultat |
|---|---|
| Repères | **4/4** placés aux coordonnées Camptocamp ; le document sans géométrie reste dans la liste avec « Pas de position sur Camptocamp » |
| Synchronisation | clic repère → élément de liste actif et fiche flottante ; clic liste → repère actif et recentrage |
| Appels API Camptocamp | **0** de plus : coordonnées issues du résultat de recherche ; `connect-src 'none'` |
| Tuiles | Desktop 1280×800 : 20 au chargement, +24 par zoom ; mobile 390×844 : 27, +36 par zoom |
| Origine non déclarée | image bloquée par la CSP (`securitypolicyviolation`) |
| **Trusted Types** | Leaflet écrit `innerHTML` au démarrage (détection SVG, boutons de zoom) et dans son contrôle d'attribution : **bloqué** par `trusted-types 'none'`. Solution testée : politique `default` en **liste blanche** des 4 chaînes statiques de Leaflet ; tout autre `innerHTML` (dont un `<img onerror>` injecté) reste refusé. Attribution rendue par nos soins en `textContent` |
| **Referer des tuiles** | **absent** (iframe `srcdoc` sandboxée, origine opaque). Conforme pour IGN et swisstopo (aucune exigence lue), **problématique pour OSM** dont la politique attend un Referer valide. Chez un hôte qui sert la vue depuis un sous-domaine dédié (Claude : `{hash}.claudemcpcontent.com` dans la spec), le Referer peut exister : à vérifier hôte par hôte (spike S1) |

Côté ChatGPT, la doc lue exige une CSP « qui autorise les domaines exacts » utilisés, revue à la soumission ; les noms de champs propres à OpenAI n'ont pas été confirmés (à vérifier en S1).

## 5. Comportement Desktop et mobile

Testé en 1280×800 et 390×844 (tactile émulé) : carte plein cadre, repères cliquables, fiche flottante en bas. Les maquettes v2 détaillent la feuille repliable mobile (aperçu → fiche dépliée). Non testé : les gestes réels dans les apps mobiles ChatGPT et Claude (plein écran mobile non documenté côté OpenAI).

## 6. Photos

- L'API fournit la **licence par image** (`CC-BY-SA-3.0` pour les images collaboratives vues) mais **pas l'auteur** dans l'association : afficher l'auteur demande un appel `/images/{id}` par photo, à vérifier.
- Schéma d'URL des fichiers (`media.camptocamp.org/c2corg-active/<filename>` et variantes `BI`…) **non documenté** : inféré d'un seul exemple.
- La page « Licences des contenus » de Camptocamp n'a pas pu être lue (JavaScript requis).

**Recommandation (D-C2)** : en V1, visuel de marque partout (aucune photo) ; photos en V1.1 une fois la règle d'attribution confirmée avec Camptocamp, avec une **seule** photo par fiche et zéro appel supplémentaire dans la liste. Le visuel de marque est conçu pour ne pas dégrader l'interface (voir maquettes, état « Pas de photo »).

## 7. Ce qui reste en V2

Tracés (`geom_detail`, déjà présent pour certains itinéraires), couches avancées, relief 3D, photos multiples, waypoints autour de la carte.

## 8. Reproduire

```bash
cd spikes/carto && npm ci && npm run build && npm test   # Chromium via Playwright
```
