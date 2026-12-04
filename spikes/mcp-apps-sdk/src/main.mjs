// Lance le serveur de spike : stdio (défaut) ou HTTP local (--http PORT) pour le test navigateur.
import http from "node:http";
import { readFileSync } from "node:fs";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer, stats, api } from "./server.mjs";

const i = process.argv.indexOf("--http");
if (i < 0) {
  await createServer().connect(new StdioServerTransport());
} else {
  const port = Number(process.argv[i + 1] ?? 3999);
  const page = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url));
  http.createServer(async (req, res) => {
    if (req.url === "/" || req.url === "/host.html") { res.setHeader("content-type", "text/html"); return res.end(page("host.html")); }
    if (req.url === "/host.js") { res.setHeader("content-type", "text/javascript"); return res.end(page("host.js")); }
    if (req.url === "/__stats") { res.setHeader("content-type", "application/json"); return res.end(JSON.stringify({ ...stats, cache: api.metrics })); }
    if (req.url === "/mcp") {
      let body = ""; for await (const c of req) body += c;
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      const server = createServer();                    // sans état : un serveur par requête, cache partagé au niveau du module
      res.on("close", () => { transport.close(); server.close(); });
      await server.connect(transport);
      return transport.handleRequest(req, res, body ? JSON.parse(body) : undefined);
    }
    res.statusCode = 404; res.end();
  }).listen(port, "127.0.0.1", () => console.error(`spike http on ${port}`));
}
