// Spike carto : la vue tourne dans une iframe sandbox="allow-scripts" (comme chez un hôte MCP Apps),
// avec la CSP qu'un hôte dériverait de _meta.ui.csp.resourceDomains = [origine des tuiles].
// Les tuiles viennent d'un serveur local de TEST (tuiles grises synthétiques, jamais montrées comme une carte).
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PNG } from "pngjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const png = new PNG({ width: 256, height: 256 });
for (let i = 0; i < png.data.length; i += 4) { const p = i / 4, x = p % 256, y = (p / 256) | 0; const edge = x === 0 || y === 0; png.data[i] = png.data[i + 1] = png.data[i + 2] = edge ? 200 : 236; png.data[i + 3] = 255; }
const TILE = PNG.sync.write(png);

const tileLog = [];
const tiles = http.createServer((req, res) => {
  tileLog.push({ url: req.url, referer: req.headers.referer ?? null, origin: req.headers.origin ?? null, ua: req.headers["user-agent"] ? "present" : null });
  res.writeHead(200, { "content-type": "image/png", "cache-control": "max-age=86400" }); res.end(TILE);
}).listen(4101, "127.0.0.1");
const other = http.createServer((req, res) => { tileLog.push({ url: "UNDECLARED " + req.url }); res.end(); }).listen(4102, "127.0.0.1");

const TILE_ORIGIN = "http://127.0.0.1:4101";
const csp = `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: ${TILE_ORIGIN}; connect-src 'none'; require-trusted-types-for 'script'; trusted-types default`;
// Politique Trusted Types « default » en liste blanche : seules les chaînes statiques de Leaflet passent
// (détection SVG/VML, boutons de zoom). Toute autre affectation innerHTML (texte contributeur compris) est refusée.
const TT = `(function(){var A=new Set(['<svg/>','<v:shape adj="1"/>','<span aria-hidden="true">+</span>','<span aria-hidden="true">&#x2212;</span>']);window.__ttRejected=[];trustedTypes.createPolicy('default',{createHTML:function(s){if(A.has(s))return s;window.__ttRejected.push(String(s).slice(0,40));return null;}});})();`;
const boot = TT + `window.__TILE_URL__=${JSON.stringify(TILE_ORIGIN + "/{z}/{x}/{y}.png")};window.__ATTRIBUTION__="Tuiles de test synthétiques";`;
const view = readFileSync("dist/map.template.html", "utf8").replace("/*__CSP__*/", csp).replace("/*__BOOT__*/", () => boot);
const host = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style></head><body><iframe id="v" sandbox="allow-scripts"></iframe><script>document.getElementById("v").srcdoc=${JSON.stringify(view).replace(/<\//g, "<\\/")};</script></body></html>`);
}).listen(4100, "127.0.0.1");

const out = {};
const browser = await chromium.launch();
try {
  for (const [name, vp] of [["desktop", { width: 1280, height: 800 }], ["mobile", { width: 390, height: 844 }]]) {
    tileLog.length = 0;
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, isMobile: name === "mobile", hasTouch: name === "mobile" });
    const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto("http://127.0.0.1:4100/");
    const frame = await (await page.waitForSelector("iframe")).contentFrame();
    await frame.waitForFunction(() => window.__mapReady === true, null, { timeout: 8000 }).catch((e) => { console.log("ERRORS", errors); throw e; });
    await page.waitForTimeout(800);
    const r = { markers: await frame.evaluate(() => window.__markerCount), tilesInitial: tileLog.length };
    assert.equal(r.markers, 4, "4 repères pour 4 itinéraires géolocalisés ; aucun pour le document sans géométrie");
    // Carte -> liste
    await frame.locator(".leaflet-marker-icon").nth(3).click();
    r.selectedFromMap = await frame.evaluate(() => window.__selected);
    r.listHighlighted = await frame.locator(".item.on").count();
    if (name === "desktop") {
      // Liste -> carte
      await frame.locator(".item").nth(1).click();
      r.selectedFromList = await frame.evaluate(() => window.__selected);
      r.activePins = await frame.locator(".pin.on").count();
      assert.equal(r.activePins, 1);
      await frame.locator(".item").nth(4).click();
      r.sheetForNoGeom = await frame.locator("#sheet").textContent();
      assert.match(r.sheetForNoGeom, /Pas de position sur Camptocamp/);
    }
    // Déplacement + zoom : combien de tuiles en plus ?
    const before = tileLog.length;
    await frame.evaluate(() => document.querySelector(".leaflet-control-zoom-in").click());
    await page.waitForTimeout(800);
    r.tilesAfterOneZoom = tileLog.length - before;
    // CSP : une image d'une origine non déclarée doit être bloquée.
    r.cspBlocked = await frame.evaluate(() => new Promise((ok) => {
      document.addEventListener("securitypolicyviolation", (e) => ok(e.blockedURI), { once: true });
      const i = new Image(); i.src = "http://127.0.0.1:4102/x.png"; setTimeout(() => ok(null), 1500);
    }));
    assert.ok(r.cspBlocked && r.cspBlocked.includes("4102"));
    assert.ok(!tileLog.some((t) => t.url?.startsWith("UNDECLARED")));
    r.innerHtmlRejected = await frame.evaluate(() => { try { document.body.insertAdjacentHTML("beforeend", "<img src=x onerror=window.__pwned=1>"); return false; } catch { return true; } });
    assert.equal(r.innerHtmlRejected, true);
    r.ttRejected = await frame.evaluate(() => window.__ttRejected);
    r.tileRequestHeaders = tileLog.slice(0, 1).map(({ referer, origin }) => ({ referer, origin }));
    r.apiCalls = 0; // la vue n'a aucun accès réseau hors tuiles (connect-src 'none')
    r.errors = errors;
    await page.screenshot({ path: `dist/carto-${name}.png` });
    out[name] = r;
    await page.close();
  }
  writeFileSync("dist/results.json", JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  console.log("CARTO OK");
} finally { await browser.close(); tiles.close(); other.close(); host.close(); }
