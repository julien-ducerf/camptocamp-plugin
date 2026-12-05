// Spike carto : vue dans une iframe sandbox="allow-scripts" (comme chez un hôte MCP Apps), CSP dérivée de
// _meta.ui.csp.resourceDomains. Trois serveurs de tuiles LOCAUX de test jouent IGN, OpenTopoMap et swisstopo
// (tuiles grises synthétiques) : on teste la logique de choix, de repli et d'indisponibilité, pas le rendu réel.
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PNG } from "pngjs";
import { pickBasemap } from "./src/basemap.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

// ---------- tests unitaires du choix de fond ----------
// ids réels des régions « country » Camptocamp (relevés sur l'API le 04/12/2026)
const FR = { document_id: 14274, area_type: "country" }, CH = { document_id: 14067, area_type: "country" }, IT = { document_id: 14270, area_type: "country" };
assert.deepEqual(pickBasemap([{ areas: [FR] }, { areas: [FR] }]), ["ign", "otm"]);
assert.deepEqual(pickBasemap([{ areas: [CH] }]), ["swisstopo", "otm"]);
assert.deepEqual(pickBasemap([{ areas: [FR] }, { areas: [CH] }]), ["otm"], "frontalier mélangé");
assert.deepEqual(pickBasemap([{ areas: [FR, CH] }]), ["otm"], "itinéraire à cheval");
assert.deepEqual(pickBasemap([{ areas: [FR] }, {}]), ["otm"], "pays inconnu");
// cas réels : La Poire (1860800) porte Italie + France ; une recherche « Mont Blanc » mélange France et Italie
assert.deepEqual(pickBasemap([{ document_id: 1860800, areas: [IT, FR, { document_id: 14366, area_type: "admin_limits" }] }]), ["otm"], "La Poire, IT+FR");
assert.deepEqual(pickBasemap([{ areas: [FR] }, { areas: [IT] }, { areas: [IT, FR] }]), ["otm"], "recherche Mont Blanc mixte");
assert.deepEqual(pickBasemap([{ document_id: 197338, areas: [CH, { document_id: 14384, area_type: "admin_limits" }] }]), ["swisstopo", "otm"], "De Chalais, Valais");
assert.deepEqual(pickBasemap([]), ["otm"]);

// ---------- serveurs ----------
const png = new PNG({ width: 256, height: 256 });
for (let i = 0; i < png.data.length; i += 4) { const p = i / 4, x = p % 256, y = (p / 256) | 0; const e = x === 0 || y === 0; png.data[i] = png.data[i + 1] = png.data[i + 2] = e ? 200 : 236; png.data[i + 3] = 255; }
const TILE = PNG.sync.write(png);
const log = [];
const mode = { ign: "ok", otm: "ok" };
const mk = (name, port) => http.createServer((req, res) => {
  log.push({ src: name, url: req.url, referer: req.headers.referer ?? null });
  if (mode[name] === "fail") { res.writeHead(503); return res.end(); }
  res.writeHead(200, { "content-type": "image/png", "cache-control": "max-age=86400" }); res.end(TILE);
}).listen(port, "127.0.0.1");
const servers = [mk("ign", 4111), mk("otm", 4112)];
const SOURCES = {
  ign: { url: "http://127.0.0.1:4111/{z}/{x}/{y}.png", attribution: "TEST-IGN", maxZoom: 16 },
  otm: { url: "http://127.0.0.1:4112/{z}/{x}/{y}.png", attribution: "TEST-OTM", maxZoom: 15 },
};
const FR_AREAS = [1, 2, 3, 4].map(() => ({ areas: [FR] }));
const TT = `(function(){var A=new Set(['<svg/>','<v:shape adj="1"/>','<span aria-hidden="true">+</span>','<span aria-hidden="true">&#x2212;</span>']);window.__ttRejected=[];trustedTypes.createPolicy('default',{createHTML:function(s){if(A.has(s))return s;window.__ttRejected.push(String(s).slice(0,40));return null;}});})();`;
let scenario = {};
const host = http.createServer((req, res) => {
  const { declared, areas } = scenario;
  const csp = `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: ${declared.join(" ")}; connect-src 'none'; require-trusted-types-for 'script'; trusted-types default`;
  const boot = TT + `window.__SOURCES__=${JSON.stringify(SOURCES)};window.__DOCS_AREAS__=${JSON.stringify(areas)};`;
  const view = readFileSync("dist/map.template.html", "utf8").replace("/*__CSP__*/", csp).replace("/*__BOOT__*/", () => boot);
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style></head><body><iframe sandbox="allow-scripts"></iframe><script>document.querySelector("iframe").srcdoc=${JSON.stringify(view).replace(/<\//g, "<\\/")};</script></body></html>`);
}).listen(4110, "127.0.0.1");

const SCENARIOS = [
  { name: "nominal-france", declared: ["http://127.0.0.1:4111", "http://127.0.0.1:4112"], areas: FR_AREAS, mode: { ign: "ok", otm: "ok" }, expect: "ign" },
  { name: "ign-en-panne-repli-otm", declared: ["http://127.0.0.1:4111", "http://127.0.0.1:4112"], areas: FR_AREAS, mode: { ign: "fail", otm: "ok" }, expect: "otm" },
  { name: "hote-refuse-domaine-ign", declared: ["http://127.0.0.1:4112"], areas: FR_AREAS, mode: { ign: "ok", otm: "ok" }, expect: "otm" },
  { name: "frontalier-pays-mixtes", declared: ["http://127.0.0.1:4111", "http://127.0.0.1:4112"], areas: [{ areas: [FR] }, {}, { areas: [FR] }, { areas: [FR] }], mode: { ign: "ok", otm: "ok" }, expect: "otm" },
  { name: "sans-connexion-aux-tuiles", declared: ["http://127.0.0.1:4111", "http://127.0.0.1:4112"], areas: FR_AREAS, mode: { ign: "fail", otm: "fail" }, expect: null },
  { name: "hote-refuse-tout-domaine", declared: [], areas: FR_AREAS, mode: { ign: "ok", otm: "ok" }, expect: null },
];

const out = {};
const browser = await chromium.launch();
try {
  for (const sc of SCENARIOS) for (const [dev, vp] of [["desktop", { width: 1280, height: 800 }], ["mobile", { width: 390, height: 844 }]]) {
    scenario = sc; Object.assign(mode, sc.mode); log.length = 0;
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, isMobile: dev === "mobile", hasTouch: dev === "mobile" });
    await page.goto("http://127.0.0.1:4110/");
    const frame = await (await page.waitForSelector("iframe")).contentFrame();
    await frame.waitForFunction(() => window.__mapReady === true, null, { timeout: 8000 });
    await page.waitForTimeout(1500);
    const r = {
      basemap: await frame.evaluate(() => window.__basemap), tried: await frame.evaluate(() => window.__basemapLog),
      markers: await frame.evaluate(() => window.__markerCount), banner: await frame.locator("#nomap").isVisible(),
      attribution: await frame.locator("#attr").textContent(), tileRequests: log.length,
    };
    assert.equal(r.basemap, sc.expect, `${sc.name}/${dev} : fond attendu ${sc.expect}`);
    assert.equal(r.markers, 4, "les repères ne dépendent jamais du fond");
    assert.equal(r.banner, sc.expect === null);
    // Les résultats restent accessibles : sélection depuis un repère, et (Desktop) depuis la liste.
    await frame.locator(".leaflet-marker-icon").nth(3).click({ force: true });
    r.selectFromMap = await frame.evaluate(() => window.__selected);
    assert.equal(r.selectFromMap, 54085);
    if (dev === "desktop") { await frame.locator(".item").nth(0).click(); r.selectFromList = await frame.evaluate(() => window.__selected); assert.equal(r.selectFromList, 1944775); }
    // Pas de boucle de réessai : après abandon, un déplacement ne relance pas de requêtes vers un fond abandonné.
    const before = log.length;
    await frame.evaluate(() => document.querySelector(".leaflet-control-zoom-in").click());
    await page.waitForTimeout(1000);
    r.tileRequestsAfterZoom = log.length - before;
    if (sc.expect === null) assert.equal(r.tileRequestsAfterZoom, 0, "aucune requête après abandon de tous les fonds");
    if (dev === "desktop") await page.screenshot({ path: `dist/${sc.name}.png` });
    out[`${sc.name}/${dev}`] = r;
    await page.close();
  }
  writeFileSync("dist/results-fallback.json", JSON.stringify(out, null, 2));
  for (const [k, v] of Object.entries(out)) console.log(k.padEnd(38), JSON.stringify({ basemap: v.basemap, tried: v.tried, banner: v.banner, req: v.tileRequests, reqAfterZoom: v.tileRequestsAfterZoom }));
  console.log("CARTO FALLBACK OK");
} finally { await browser.close(); servers.forEach((s) => s.close()); host.close(); }
