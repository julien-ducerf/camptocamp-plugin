import L from "leaflet";
import { App } from "@modelcontextprotocol/ext-apps";
import { SOURCES, CASES } from "../src/sources.mjs";

const R = 6378137;
const toLL = ([x, y]) => [(2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180 / Math.PI, (x / R) * 180 / Math.PI];
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const results = {};
const inter = { drag: 0, zoom: 0 };
let hostCtx = null;
const grid = document.getElementById("grid");
const cspViolations = [];
document.addEventListener("securitypolicyviolation", (e) => cspViolations.push(e.blockedURI));

for (const c of CASES) {
  const s = SOURCES[c.source];
  const card = el("section", "case");
  const status = el("div", "status", "chargement…");
  card.append(el("h2", null, c.title), el("div", "src", s.label));
  const box = el("div", "map"); card.append(box, status, el("div", "attr", s.attribution));
  grid.append(card);
  const map = L.map(box, { attributionControl: false, zoomControl: true }).setView(toLL(c.geom), c.zoom);
  L.marker(toLL(c.geom), { icon: L.divIcon({ html: el("div", "pin"), className: "", iconSize: [18, 18] }) }).addTo(map);
  const r = (results[c.id] = { source: c.source, loaded: 0, errors: 0 });
  const layer = L.tileLayer(s.url, { maxZoom: s.maxZoom });
  layer.on("tileload", () => { r.loaded++; upd(); });
  layer.on("tileerror", () => { r.errors++; upd(); });
  layer.addTo(map);
  // Interactions réelles de l'utilisateur (glisser, zoom molette, pincement, boutons +/−)
  map.on("dragend", () => { inter.drag++; }); map.on("zoomend", () => { inter.zoom++; });
  function upd() {
    r.status = r.loaded > 0 && r.errors === 0 ? "ok" : r.loaded > 0 ? "partiel" : r.errors > 0 ? "échec" : "en attente";
    status.textContent = `${r.status} · ${r.loaded} tuiles chargées · ${r.errors} erreurs`;
    status.dataset.s = r.status;
  }
}

// Diagnostic : rien de personnel, seulement des compteurs.
function report() {
  return { at: new Date().toISOString(), userAgent: navigator.userAgent, origin: String(location.origin), results, interactions: inter, host: hostCtx, viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, prefersDark: matchMedia('(prefers-color-scheme: dark)').matches }, cspViolations: [...new Set(cspViolations)].slice(0, 10) };
}
const pre = document.getElementById("diag");
setInterval(() => { pre.textContent = JSON.stringify(report(), null, 2); }, 1000);
window.__report = report;

let app = null;
try {
  app = new App({ name: "camptocamp-host-check", version: "0.0.1" }, {}, { autoResize: true });
  await Promise.race([app.connect(), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))]);
  const ctx = () => { const c = app.getHostContext?.() ?? {}; hostCtx = { theme: c.theme ?? null, displayMode: c.displayMode ?? null, availableDisplayModes: c.availableDisplayModes ?? null, platform: c.platform ?? null, locale: c.locale ?? null }; document.documentElement.dataset.theme = c.theme === "dark" ? "dark" : "light"; };
  ctx(); app.onhostcontextchanged = () => ctx();
  const hv = app.getHostVersion?.(); document.getElementById("hostinfo").textContent = "Hôte MCP Apps connecté" + (hv?.name ? ` : ${hv.name}` : "") + ".";
} catch { document.getElementById("hostinfo").textContent = "Aucun hôte MCP Apps : page ouverte directement dans un navigateur."; app = null; }
document.getElementById("send").addEventListener("click", async () => {
  const txt = "Diagnostic des fonds de carte CampToCamp (kit de test) :\n" + JSON.stringify(report(), null, 2);
  if (app) await app.sendMessage({ role: "user", content: [{ type: "text", text: txt }] }).catch(() => {});
  else navigator.clipboard?.writeText(txt).catch(() => {});
});
document.getElementById("full").addEventListener("click", () => app?.requestDisplayMode?.({ mode: "fullscreen" }).catch(() => {}));
