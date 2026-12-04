// Test serveur via un vrai client MCP sur stdio (comme un client Desktop).
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer, stats, api, UI_URI } from "./src/server.mjs";

const server = createServer();
const [a, b] = InMemoryTransport.createLinkedPair();
await server.connect(a);
const client = new Client({ name: "t", version: "0" }, { capabilities: { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } } });
await client.connect(b);
const results = {};

const { tools } = await client.listTools();
const show = tools.find((t) => t.name === "show_routes");
assert.equal(show._meta.ui.resourceUri, UI_URI);
assert.ok(show._meta["openai/ui"], "métadonnées OpenAI isolées présentes");
assert.equal(tools.find((t) => t.name === "search_routes")._meta?.ui, undefined, "les outils de données ne portent pas de resourceUri");
results.toolsMeta = "ok";

const r = await client.readResource({ uri: UI_URI });
assert.equal(r.contents[0].mimeType, "text/html;profile=mcp-app");
assert.deepEqual(r.contents[0]._meta.ui.csp.connectDomains, []);
results.resource = { mimeType: r.contents[0].mimeType, bytes: r.contents[0].text.length };

// Exigence 2 : modèle (search_routes) puis UI (show_routes) avec les mêmes critères, arguments dans un ordre différent.
const before = stats.upstreamCalls;
await client.callTool({ name: "search_routes", arguments: { location: "Vanoise", activities: ["skitouring"], limit: 4 } });
await client.callTool({ name: "show_routes", arguments: { limit: 4, activities: ["skitouring"], location: "Vanoise" } });
assert.equal(stats.upstreamCalls - before, 1, "une seule requête API pour deux appels d'outil équivalents");
// Deux get_route concurrents (modèle + UI) : coalescés.
const b2 = stats.upstreamCalls;
const [g1, g2] = await Promise.all([client.callTool({ name: "get_route", arguments: { id: 54085 } }), client.callTool({ name: "get_route", arguments: { id: 54085 } })]);
assert.equal(stats.upstreamCalls - b2, 1, "deux get_route simultanés = un appel API");
results.dedupe = { upstreamCalls: stats.upstreamCalls, cache: api.metrics };

// Exigence 1 : texte contributeur hostile.
const text = g1.content[0].text;
const nonces = [...text.matchAll(/<community-text nonce="([0-9a-f]{12})">/g)].map((m) => m[1]);
assert.equal(nonces.length, 2, "deux blocs contributeur (summary + remarks)");
const nonce = nonces[0];
assert.ok(!/‮|​|\u0000/.test(text), "caractères bidi / invisibles / contrôle retirés");
assert.ok(!text.includes("javascript:"), "lien javascript: retiré");
assert.ok(!text.includes("http://example.org"), "lien non https retiré");
assert.ok(!text.includes("evil.example"), "hôte non autorisé retiré");
assert.ok(text.includes("https://www.camptocamp.org/routes/54080"), "lien interne converti en URL canonique");
for (const n of nonces) assert.equal(text.split(`</community-text nonce="${n}">`).length - 1, 1, "chaque bloc n'est fermé que par son propre marqueur");
assert.ok(!text.includes('</community-text nonce="guess">') && text.includes('‹/community-text nonce="guess">'), "le faux marqueur du contributeur est désamorcé");
const g1b = await client.callTool({ name: "get_route", arguments: { id: 54085 } });
assert.notEqual(g1b.content[0].text.match(/nonce="([0-9a-f]{12})"/)[1], nonce, "nonce différent à chaque réponse");
const remarks = g1.structuredContent.texts.find((t) => t.field === "remarks");
assert.equal(remarks.origin, "community");
results.communityText = { nonceLength: nonce.length, remarksBlocks: remarks.ast.length };

console.log(JSON.stringify(results, null, 2));
process.exit(0);
