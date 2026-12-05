import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { CASES, SOURCES, DOMAINS } from "./sources.mjs";

const UI = "ui://camptocamp/host-check";
export function createServer(html) {
  const server = new McpServer({ name: "camptocamp-host-check", version: "0.0.1" });
  registerAppTool(server, "verifier_fonds_carte", {
    title: "Vérifier les fonds de carte (test CampToCamp)",
    description: "Outil de TEST : affiche 6 cartes (IGN, swisstopo, OpenTopoMap) sur des points Camptocamp réels pour vérifier le chargement des tuiles dans cet hôte. N'appelle pas l'API Camptocamp.",
    inputSchema: {},
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    _meta: { ui: { resourceUri: UI } },
  }, async () => ({
    content: [{ type: "text", text: "Kit de vérification des fonds de carte affiché. Cas testés :\n" + CASES.map((c) => `- ${c.title} → ${SOURCES[c.source].label}`).join("\n") }],
    structuredContent: { cases: CASES.map((c) => ({ id: c.id, source: c.source })) },
  }));
  registerAppResource(server, "Vérification des fonds", UI, { description: "Kit de test des fonds de carte" },
    async () => ({ contents: [{ uri: UI, mimeType: RESOURCE_MIME_TYPE, text: html,
      _meta: { ui: { csp: { connectDomains: [], resourceDomains: DOMAINS }, prefersBorder: true }, "openai/ui": { availableDisplayModes: ["inline", "fullscreen"] } } }] }));
  return server;
}
if (process.argv[1] && /server\.(m?js)$/.test(process.argv[1]) && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("./host-check.html", import.meta.url), "utf8");
  await createServer(html).connect(new StdioServerTransport());
}
