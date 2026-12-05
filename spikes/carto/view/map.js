// Vue cartographique minimale : liste + carte synchronisées, repères = géométries renvoyées par search_routes.
// Aucune requête vers l'API : les coordonnées arrivent avec le résultat de l'outil.
import L from "leaflet";
import { ROUTE_POINTS, toLatLng } from "../src/geo-fixtures.mjs";

import { pickBasemap } from "../src/basemap.mjs";
const SOURCES = window.__SOURCES__;            // { id: { url, attribution, maxZoom } } — domaines déclarés dans resourceDomains
const DOCS_AREAS = window.__DOCS_AREAS__ ?? []; // régions Camptocamp des documents affichés
const ROUTES = [
  { id: 1944775, title: "Couloir Ouest", prefix: "Croix des Verdons / Dent de Burgin" },
  { id: 1618656, title: "Couloir S", prefix: "Roc de Burel" },
  { id: 1525817, title: "Pointe de Claret et Aiguille de Méan Martin depuis la Femma", prefix: "" },
  { id: 54085, title: "Versant W par le Glacier du Geay", prefix: "Mont Pourri" },
  // Cas de test « donnée absente » : un document sans géométrie n'a pas de repère (aucune position inventée).
  { id: 0, title: "Itinéraire sans géométrie (cas de test)", prefix: "" },
];

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const list = document.getElementById("list");
const sheet = document.getElementById("sheet");
const map = L.map("map", { attributionControl: false, zoomControl: true });
// Fond automatique + repli. Un fond qui échoue (réseau coupé, domaine refusé par l'hôte, hors couverture)
// est abandonné après ERR_MAX erreurs sans aucune tuile chargée ; on passe au suivant, une seule fois.
// Sans fond, la carte garde ses repères sur un fond neutre et la liste reste entièrement utilisable.
const ERR_MAX = 4;
const chain = pickBasemap(DOCS_AREAS).filter((id) => SOURCES[id]);
window.__basemapLog = [];
let layer = null;
function useSource(i) {
  if (layer) { map.removeLayer(layer); layer = null; }
  const id = chain[i];
  const attr = document.getElementById("attr");
  if (!id) {
    document.getElementById("nomap").hidden = false;
    attr.textContent = "Données © contributeurs Camptocamp";
    window.__basemap = null; window.__basemapLog.push("none");
    return;
  }
  const src = SOURCES[id];
  let errors = 0, loaded = 0, given = false;
  layer = L.tileLayer(src.url, { maxZoom: src.maxZoom, minZoom: 6 });
  layer.on("tileload", () => { loaded++; });
  layer.on("tileerror", () => { errors++; if (!given && loaded === 0 && errors >= ERR_MAX) { given = true; useSource(i + 1); } });
  layer.addTo(map);
  // Attribution rendue par nos soins (textContent) : le contrôle natif de Leaflet écrit en innerHTML.
  attr.textContent = src.attribution + " · Données © contributeurs Camptocamp";
  window.__basemap = id; window.__basemapLog.push(id);
}
useSource(0);

const markers = new Map();
const items = new Map();
let current = null;

function pin(active) {
  const d = el("div", "pin" + (active ? " on" : ""));
  return L.divIcon({ html: d, className: "pin-wrap", iconSize: [28, 28], iconAnchor: [14, 14] });
}
function select(id, from) {
  if (current != null) { markers.get(current)?.setIcon(pin(false)); items.get(current)?.classList.remove("on"); }
  current = id;
  markers.get(id)?.setIcon(pin(true));
  const it = items.get(id); it?.classList.add("on");
  if (from === "map") it?.scrollIntoView({ block: "nearest" });
  const r = ROUTES.find((x) => x.id === id);
  sheet.replaceChildren(el("div", "s-pre", r.prefix), el("div", "s-title", r.title),
    el("div", "s-pos", markers.has(id) ? "Point fourni par Camptocamp" : "Pas de position sur Camptocamp"));
  sheet.hidden = false;
  if (from === "list" && markers.has(id)) map.panTo(markers.get(id).getLatLng());
  window.__selected = id;
}

const bounds = [];
for (const r of ROUTES) {
  const li = el("li", "item");
  li.append(el("span", "pre", r.prefix), el("span", "t", r.title));
  const g = ROUTE_POINTS[r.id]?.geom;
  if (g) {
    const ll = toLatLng(g); bounds.push(ll);
    const m = L.marker(ll, { icon: pin(false), keyboard: true, title: r.title }).addTo(map);
    m.on("click", () => select(r.id, "map"));
    markers.set(r.id, m);
  } else li.append(el("span", "nopos", "Pas de position sur Camptocamp"));
  li.addEventListener("click", () => select(r.id, "list"));
  items.set(r.id, li); list.append(li);
}
map.fitBounds(bounds, { padding: [40, 40] });
window.__markerCount = markers.size;
window.__mapReady = true;
