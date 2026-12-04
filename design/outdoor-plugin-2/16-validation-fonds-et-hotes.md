# 16 — Validation des fonds de carte, du repli et des hôtes réels (04/12/2026, fin d'après-midi)

Suite des décisions de Julien du 04/12/2026 (16 h 28) : D-C1 accordé **sous conditions** (attributions, conditions
propres à chaque couche, fair use), fond automatique selon la zone sans sélecteur, aucun proxy de tuiles, et
« une carte indisponible ne doit jamais empêcher l'accès aux résultats ».

Légende : **Fait** = vérifié dans une source officielle ou mesuré ; **Hypothèse** = déduit, non confirmé ;
**Non vérifié** = à faire, avec la façon de le faire.

## 1. Fonds retenus et couches exactes

| Zone | Couche | Gabarit d'URL (sans clé) | Domaine CSP | Attribution affichée (provisoire) |
|---|---|---|---|---|
| France | IGN **Plan IGN v2** `GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2` | `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&FORMAT=image/png` | `https://data.geopf.fr` | « © IGN – Plan IGN » |
| Suisse | swisstopo **carte nationale couleur** `ch.swisstopo.pixelkarte-farbe` | `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg` | `https://wmts.geo.admin.ch` | « © Données : swisstopo » |
| Ailleurs, frontalier, mixte | **OpenTopoMap** | `https://tile.opentopomap.org/{z}/{x}/{y}.png` (zoom ≤ 17) | `https://tile.opentopomap.org` | « © contributeurs OpenStreetMap · OpenTopoMap (CC-BY-SA) » |

### IGN

- **Fait** : les identifiants `GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`, `GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR` (« Carte TOPO 25 »)
  et `GEOGRAPHICALGRIDSYSTEMS.MAPS` figurent dans le code officiel de l'IGN (dépôts GitHub `IGNF/cartes-ign-app`,
  fichier de configuration des couches, et `IGNF/cartes.gouv.fr-edito`), servis par `https://data.geopf.fr/wmts`.
- **Fait** : le service WMTS de la Géoplateforme se déclare sans frais (« Fees: none », mot-clé « Public ») ; les CGU
  de cartes.gouv.fr renvoient à la licence fixée par chaque fournisseur, Licence Ouverte Etalab par défaut ; le WMTS
  n'est pas soumis aux limites de débit des autres services.
- **Hypothèse** : SCAN 25 n'est pas en accès libre sans clé (le script `check_ign_key.sh` de Geotrek-admin teste
  justement ces couches avec une clé). **Décision proposée : V1 = Plan IGN v2 uniquement, SCAN 25 exclu** tant que
  le kit (§4) ne montre pas un chargement sans clé et que sa licence n'est pas lue.
- **Non vérifié** : la formulation d'attribution exacte demandée par l'IGN pour Plan IGN v2, et la licence de la
  couche elle-même (pages de jeux de données rendues en JavaScript, illisibles depuis cet environnement). À lire
  par Julien sur la fiche du jeu de données « Plan IGN » de cartes.gouv.fr ; la mention provisoire reste « © IGN ».
- **Non vérifié** : les paramètres `STYLE=normal` et `TILEMATRIXSET=PM` en conditions réelles. C'est le premier
  point que le kit tranche (une erreur de paramètre donne « échec » sur le cas `fr`).

### swisstopo

- **Fait** (documentation technique officielle geo.admin.ch, page « XYZ ») : service XYZ uniquement en EPSG:3857,
  gabarit `https://wmts.geo.admin.ch/1.0.0/{Layer}/default/{Time}/3857/{z}/{x}/{y}.{ext}`, `{Time}` = `current`.
- **Fait** : sans inscription ; usage gratuit dans la limite du fair use (de l'ordre de 20 000 utilisateurs par
  jour selon les conditions publiées) ; attribution « © Data: swisstopo », traduite ici « © Données : swisstopo ».
- **Non vérifié** : l'extension `jpeg` pour cette couche (format annoncé par le GetCapabilities, non relu en entier)
  et la couverture hors de Suisse (cas `ch-edge` du kit).

### OpenTopoMap

- **Fait** : tuiles CC-BY-SA, données © contributeurs OpenStreetMap ; nommer opentopomap.org ; prendre contact pour
  un usage important ; zoom maximal 17.
- **Fait, et c'est un risque** : le README GitHub du projet annonce l'abandon progressif des tuiles raster au
  profit du vectoriel. Le repli « aucun fond » (§3) couvre une disparition brutale ; une solution de remplacement
  serait à choisir avant la V1.1 si l'annonce se concrétise.
- **Fait** (règles d'attribution de l'OSMF) : « © OpenStreetMap contributors » avec lien vers
  `openstreetmap.org/copyright`, dans un coin de la carte ; repli possible seulement après une interaction, avec un
  bouton (i) toujours visible.
- **Non vérifié** : la page « about » d'OpenTopoMap (illisible ici) pour une éventuelle limite d'usage chiffrée.
  **Proposition** : écrire à OpenTopoMap avant la mise en service publique, comme leur page le demande pour les gros usages.

### OSM standard

Écarté : la vue tourne dans une iframe `srcdoc` sandboxée, qui n'envoie pas de Referer, ce que la politique des
tuiles OSM exige.

## 2. Choix automatique selon la zone et cas frontaliers

Règle V1 (code : `spikes/carto/src/basemap.mjs`, testée) : on lit les régions Camptocamp de type `country`
renvoyées avec **chaque** document affiché, sans géométrie de frontière embarquée et sans appel supplémentaire.

| Situation | Fond |
|---|---|
| Tous les documents en France seule (région 14274) | IGN, repli OpenTopoMap |
| Tous en Suisse seule (14067) | swisstopo, repli OpenTopoMap |
| Pays mélangés, un document à deux pays, pays inconnu, liste vide | OpenTopoMap |

Cas réels testés (ids relevés sur l'API le 04/12/2026) : « La Poire » (1860800) porte Italie (14270) et France ;
une recherche « Mont Blanc » ou « Chablais » mélange les pays ; « De Chalais en aller-retour » (197338) est en
Suisse seule. Conséquence assumée : près des frontières, le fond est OpenTopoMap, homogène plutôt que coupé net.

## 3. Sans connexion aux tuiles : les résultats restent accessibles (mesuré)

Spike `spikes/carto`, 6 scénarios × Desktop (1100 px) et mobile (390 px), vue dans une iframe `sandbox="allow-scripts"`
avec la CSP dérivée des domaines déclarés et Trusted Types imposé. Serveurs de tuiles **locaux** de test : on teste
la logique, pas le rendu réel des fournisseurs.

| Scénario | Fond final | Bandeau « Fond de carte indisponible » | Requêtes de tuiles |
|---|---|---|---|
| France nominal | IGN | non | — |
| IGN en panne | IGN → OpenTopoMap | non | — |
| Hôte qui refuse le domaine IGN | IGN → OpenTopoMap | non | — |
| Frontalier, pays mixtes | OpenTopoMap | non | — |
| Aucune tuile joignable | aucun | oui | 30 à 54 au total, puis **0 après zoom** |
| Hôte qui refuse tous les domaines | aucun | oui | 0 |

Dans les 12 cas : les 4 repères sont affichés, la sélection marche depuis la carte et depuis la liste. Un fond est
abandonné après 4 erreurs sans aucune tuile chargée ; pas de boucle de réessai. Quand aucun fond ne reste,
l'attribution se réduit à « Données © contributeurs Camptocamp ».

## 4. Hôtes réels

### Résultat dans Claude Desktop (macOS, 04/12/2026, 16 h 54)

Kit installé dans le Claude Desktop de Julien (serveur stdio local) :

| Cas | Fond | Résultat |
|---|---|---|
| fr | Plan IGN v2 | passe |
| fr-scan | SCAN 25 touristique | **échec : 0 tuile chargée, 13 erreurs** |
| ch | swisstopo | passe |
| it | OpenTopoMap | passe |
| border | Plan IGN v2 au point frontalier La Poire | passe |
| ch-edge | swisstopo au point frontalier La Poire | passe |

Niveau de preuve : l'échec de SCAN 25 est **vu sur capture par Julien**. Les cinq succès viennent de la lecture
du diagnostic par l'assistant de la conversation Claude Desktop ; je n'ai pas eu le JSON moi-même.
Le code HTTP de l'échec SCAN 25 n'est pas connu. **Hypothèse** : accès restreint (SCAN 25 relève des données
à accès restreint de la Géoplateforme, avec licence propre) ; un 401 ou 403 le confirmerait, une erreur d'URL
ou de nom de couche reste possible.

Conséquences :
- **SCAN 25 écarté de la V1** (décision de Julien, 16 h 54). Plan IGN v2 reste le fond France. Le repli
  automatique (IGN → OpenTopoMap → aucun fond) évite de toute façon la carte grise.
- IGN et swisstopo semblent couvrir le point frontalier La Poire. La règle V1 reste OpenTopoMap pour les zones
  mixtes (homogénéité), mais une règle plus fine serait possible plus tard.
- **ChatGPT reste à tester** : il faut une exposition HTTPS, à valider à part.

### Préparation du kit

**Fait** : impossible depuis cet environnement (aucun appareil relié, réseau sortant bloqué vers les fournisseurs
de tuiles). Le kit `spikes/host-check` est prêt : serveur MCP stdio de test, un outil, 6 cartes sur des points
réels (France, SCAN 25, Suisse, Italie, frontière avec IGN, frontière avec swisstopo), compteurs par fond, bouton
qui envoie le diagnostic dans la conversation. Contrôlé localement (contrat MCP, CSP déclarée, rendu Desktop et
mobile sans erreur). Le protocole et la grille de résultats sont dans son README.

- Claude Desktop : test local en stdio, rien à exposer.
- ChatGPT : exige un serveur HTTPS joignable, donc un tunnel ou un hébergement de test, **à valider explicitement
  par Julien**, jamais sur le VPS de production.

## 5. Ce que ça déclare dans le plugin

- `_meta.ui.csp.resourceDomains` : `https://data.geopf.fr`, `https://wmts.geo.admin.ch`, `https://tile.opentopomap.org`.
- `connectDomains` : vide (aucun appel réseau de la vue hors tuiles ; E2 respectée).
- Attribution toujours visible sur Desktop ; sur mobile, ligne courte « © IGN » / « © swisstopo » / « © OSM ·
  OpenTopoMap » avec bouton (i) qui déplie la mention complète et les liens.

## 6. Conditions restantes avant de figer D-C1

1. ~~Claude Desktop~~ fait (§4) ; reste ChatGPT, Desktop et mobile.
2. Licence et attribution exactes de Plan IGN v2 lues sur la fiche officielle.
3. Contact avec OpenTopoMap avant mise en service publique, et suivi de l'abandon annoncé du raster.
4. ~~Format `jpeg` swisstopo~~ : le cas `ch` passe dans Claude Desktop.
5. SCAN 25 : seulement si Julien veut ce rendu (licence selon l'usage, coût, clé jamais exposée dans la vue).
