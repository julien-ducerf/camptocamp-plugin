// Contrôle du mode HTTP (sans tunnel) : contrat MCP sur le bon chemin, refus de tout le reste, liaison locale.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { networkInterfaces } from "node:os";

const TOKEN = "jeton-de-test";
const p = spawn("node", ["src/http.mjs", "--port", "8791", "--token", TOKEN, "--ttl", "1"], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((r) => p.stdout.once("data", r));
const base = "http://127.0.0.1:8791";
try {
  const c = new Client({ name: "t", version: "0" });
  await c.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp/${TOKEN}`)));
  const { tools } = await c.listTools(); assert.equal(tools[0].name, "verifier_fonds_carte");
  const r = await c.readResource({ uri: tools[0]._meta.ui.resourceUri });
  assert.equal(r.contents[0].mimeType, "text/html;profile=mcp-app");
  assert.deepEqual(r.contents[0]._meta.ui.csp.connectDomains, []);
  const call = await c.callTool({ name: "verifier_fonds_carte", arguments: {} });
  assert.equal(call.structuredContent.cases.length, 6);
  await c.close();
  const st = async (path, init) => (await fetch(base + path, init)).status;
  assert.equal(await st("/mcp", { method: "POST", body: "{}" }), 404, "sans jeton");
  assert.equal(await st("/mcp/mauvais", { method: "POST", body: "{}" }), 404, "mauvais jeton");
  assert.equal(await st("/", {}), 404);
  assert.equal(await st(`/mcp/${TOKEN}`, {}), 405, "GET refusé (pas de flux SSE)");
  assert.equal(await st(`/mcp/${TOKEN}`, { method: "POST", body: "x".repeat(70000) }), 413);
  // liaison : joignable seulement en boucle locale
  const ext = Object.values(networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal);
  if (ext) await assert.rejects(fetch(`http://${ext.address}:8791/mcp/${TOKEN}`, { method: "POST", body: "{}" }), "non joignable hors 127.0.0.1");
  console.log("HTTP KIT OK", ext ? `(refus vérifié sur ${ext.address})` : "(pas d'interface externe à tester)");
} finally { p.kill("SIGTERM"); }
