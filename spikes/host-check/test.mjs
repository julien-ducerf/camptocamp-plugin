// Vérifie le kit avant de le confier à un vrai hôte : contrat MCP (outil, ressource, CSP déclarée) puis rendu
// de la vue dans une iframe sandbox avec la CSP qu'un hôte dériverait. Dans ce conteneur les tuiles réelles
// sont bloquées : on attend donc « échec » partout, sans plantage, avec les 6 cartes et leurs repères.
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const { chromium } = createRequire(import.meta.url)("playwright");

const client = new Client({ name: "test", version: "0" });
await client.connect(new StdioClientTransport({ command: "node", args: ["src/server.mjs"] }));
const { tools } = await client.listTools();
assert.equal(tools.length, 1); const t = tools[0];
assert.equal(t.name, "verifier_fonds_carte");
const uri = t._meta.ui.resourceUri;
const res = await client.readResource({ uri });
const c = res.contents[0];
assert.equal(c.mimeType, "text/html;profile=mcp-app");
const domains = c._meta.ui.csp.resourceDomains;
assert.deepEqual(domains.sort(), ["https://data.geopf.fr", "https://tile.opentopomap.org", "https://wmts.geo.admin.ch"]);
assert.deepEqual(c._meta.ui.csp.connectDomains, []);
const call = await client.callTool({ name: t.name, arguments: {} });
assert.equal(call.structuredContent.cases.length, 6);
await client.close();
console.log("contrat MCP OK", { uri, domains });

const csp = `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: ${domains.join(" ")}; connect-src 'none'; require-trusted-types-for 'script'; trusted-types default`;
const inner = `<meta http-equiv="Content-Security-Policy" content="${csp}">` + c.text;
const srv = http.createServer((q, r) => { r.setHeader("content-type", "text/html; charset=utf-8"); r.end(`<!DOCTYPE html><iframe id=f sandbox="allow-scripts" style="width:100%;height:1400px;border:0"></iframe><script>document.getElementById('f').srcdoc=${JSON.stringify(inner).replace(/</g, "\\u003c")}</script>`); }).listen(4120);
const b = await chromium.launch();
for (const vp of [{ name: "desktop", width: 1100, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
  const p = await b.newPage({ viewport: vp });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("http://localhost:4120/"); await p.waitForTimeout(6000);
  const f = p.frames()[1];
  const out = await f.evaluate(() => ({ cards: document.querySelectorAll(".case").length, pins: document.querySelectorAll(".pin").length, rep: window.__report(), host: document.getElementById("hostinfo").textContent }));
  assert.equal(out.cards, 6); assert.equal(out.pins, 6); assert.deepEqual(errs, []);
  console.log(vp.name, out.host, Object.fromEntries(Object.entries(out.rep.results).map(([k, v]) => [k, `${v.status} ${v.loaded}/${v.errors}`])));
  await p.screenshot({ path: `/tmp/claude-0/-home-user/933a5583-6860-5db0-902e-41931ddf49da/scratchpad/host-check-${vp.name}.png`, fullPage: true });
}
await b.close(); srv.close();
console.log("HOST-CHECK KIT OK");
