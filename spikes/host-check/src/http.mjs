// Mode HTTP du kit, pour le test temporaire dans ChatGPT à travers un tunnel HTTPS.
// Surface exposée volontairement minimale :
//  - écoute sur 127.0.0.1 uniquement (le tunnel est le seul chemin depuis l'extérieur) ;
//  - un seul chemin, /mcp/<jeton aléatoire> : toute autre URL répond 404, sans rien révéler ;
//  - POST uniquement (Streamable HTTP sans état, réponses JSON, pas de SSE : compatible avec les Quick Tunnels Cloudflare) ;
//  - corps limité à 64 Ko ; aucun fichier servi, aucun autre service local relayé, aucune donnée personnelle ;
//  - arrêt automatique après --ttl minutes (60 par défaut).
import http from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = Number(arg("--port", 8787));
const TTL_MIN = Number(arg("--ttl", 60));
const TOKEN = arg("--token", randomBytes(18).toString("base64url"));
const PATH = `/mcp/${TOKEN}`;
const html = readFileSync(new URL("./host-check.html", import.meta.url), "utf8");
const stats = { requests: 0, rejected: 0, byMethod: {} };

const srv = http.createServer(async (req, res) => {
  stats.requests++;
  const path = (req.url || "").split("?")[0];
  if (path !== PATH) { stats.rejected++; res.statusCode = 404; return res.end(); }
  if (req.method !== "POST") { stats.rejected++; res.statusCode = 405; res.setHeader("allow", "POST"); return res.end(); }
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > 65536) { res.statusCode = 413; return res.end(); } chunks.push(c); }
  let body; try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { res.statusCode = 400; return res.end(); }
  for (const m of [].concat(body)) stats.byMethod[m?.method ?? "?"] = (stats.byMethod[m?.method ?? "?"] ?? 0) + 1;
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  const server = createServer(html);
  res.on("close", () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, body);
});
srv.listen(PORT, "127.0.0.1", () => {
  console.log(`Kit host-check en HTTP sur http://127.0.0.1:${PORT}${PATH}`);
  console.log(`URL à donner à ChatGPT : https://<adresse du tunnel>${PATH}`);
  console.log(`Arrêt automatique dans ${TTL_MIN} min (Ctrl+C pour arrêter avant).`);
});
const stop = () => { console.log("Arrêt. Requêtes :", JSON.stringify(stats)); srv.close(); process.exit(0); };
setTimeout(stop, TTL_MIN * 60_000).unref();
process.on("SIGINT", stop); process.on("SIGTERM", stop);
export { PATH, PORT };
