// Fonds candidats (D-C1). Identifiants IGN relevés dans le code officiel de l'IGN (dépôts IGNF/cartes-ign-app,
// IGNF/cartes.gouv.fr-edito) ; gabarit swisstopo selon docs.geo.admin.ch (XYZ, EPSG:3857) ; OpenTopoMap selon le wiki OSM.
// Les paramètres exacts (STYLE, TILEMATRIXSET, format) sont précisément ce que ce kit vérifie en conditions réelles.
// Attributions PROVISOIRES, à confirmer (doc 16).
export const SOURCES = {
  "ign-plan": { label: "IGN · Plan IGN v2", domain: "https://data.geopf.fr", maxZoom: 18,
    url: "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&FORMAT=image/png",
    attribution: "© IGN – Plan IGN" },
  "ign-scan25": { label: "IGN · SCAN 25 touristique (accès à vérifier)", domain: "https://data.geopf.fr", maxZoom: 16,
    url: "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN25TOUR&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&FORMAT=image/jpeg",
    attribution: "© IGN – SCAN 25" },
  swisstopo: { label: "swisstopo · carte nationale", domain: "https://wmts.geo.admin.ch", maxZoom: 18,
    url: "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg",
    attribution: "© Données : swisstopo" },
  otm: { label: "OpenTopoMap", domain: "https://tile.opentopomap.org", maxZoom: 17,
    url: "https://tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap (contributeurs) · OpenTopoMap (CC-BY-SA)" },
};
// Points de test RÉELS (geometry.geom de l'API Camptocamp, EPSG:3857, relevés le 04/12/2026).
export const CASES = [
  { id: "fr", title: "Mont Pourri, sommet (point de passage 37916) — France", source: "ign-plan", geom: [763671.1877527467, 5705035.608908285], zoom: 13 },
  { id: "fr-scan", title: "Même point, SCAN 25 touristique", source: "ign-scan25", geom: [763671.1877527467, 5705035.608908285], zoom: 13 },
  { id: "ch", title: "De Chalais en aller-retour (route 197338) — Suisse", source: "swisstopo", geom: [837809.3924457188, 5823681.524357267], zoom: 13 },
  { id: "it", title: "Arête du Brouillard (route 175866) — Italie", source: "otm", geom: [764211.4371523573, 5751537.317274435], zoom: 13 },
  { id: "border", title: "La Poire (route 1860800) — France et Italie : fond IGN hors de France ?", source: "ign-plan", geom: [765282.944329, 5753186.698867], zoom: 12 },
  { id: "ch-edge", title: "Même point frontalier avec swisstopo (hors Suisse)", source: "swisstopo", geom: [765282.944329, 5753186.698867], zoom: 12 },
];
export const DOMAINS = [...new Set(Object.values(SOURCES).map((s) => s.domain))];
