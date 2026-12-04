// Serveur de spike : SDK MCP 1.29 + zod 3 (comme le fork) + helpers serveur ext-apps 1.7.5.
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { apiGet, stats } from "./fake-api.mjs";
import { createCachedFetcher, canonicalUrl } from "./cache.mjs";
import { communityText, frameForModel } from "./community-text.mjs";

const BASE = "https://api.camptocamp.org";
export const UI_URI = "ui://camptocamp/explorer";
export const api = createCachedFetcher(apiGet, { ttlMs: 120_000 });
export { stats };

const RATING_KEYS = ["ski_rating", "ski_exposition", "labande_ski_rating", "labande_global_rating", "global_rating", "rock_free_rating"];
const fr = (d) => d.locales.find((l) => l.lang === "fr") ?? d.locales[0];
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined && o[k] !== null).map((k) => [k, o[k]]));

function summary(d) {
  const l = fr(d);
  return { id: d.document_id, url: `https://www.camptocamp.org/routes/${d.document_id}`, title: l.title,
    ...(l.title_prefix ? { title_prefix: l.title_prefix } : {}), activities: d.activities,
    ...pick(d, ["elevation_max", "elevation_min", "height_diff_up", "orientations"]), ratings: pick(d, RATING_KEYS) };
}

const searchShape = {
  location: z.string().optional(),
  activities: z.array(z.string()).optional(),
  limit: z.number().int().min(1).max(50).optional().default(10),
};

async function doSearch(args) {
  const url = canonicalUrl(BASE, "/routes", { q: args.location, act: args.activities, limit: args.limit ?? 10, lang: "fr" });
  const res = await api.get(url);
  return { provenance: { source: "camptocamp.org", fetched_at: new Date().toISOString(), lang: "fr" },
    total: res.total, items: res.documents.map(summary) };
}
function searchText(data) {
  return [`Found ${data.total} route(s). Showing ${data.items.length}:`, "",
    ...data.items.map((r) => `- [${r.id}] ${r.title_prefix ? r.title_prefix + " : " : ""}${r.title} (${r.activities.join(", ")})\n  URL: ${r.url}`)].join("\n");
}
async function doGet(id) {
  const d = await api.get(canonicalUrl(BASE, `/routes/${id}`, { lang: "fr" }));
  const l = fr(d);
  const texts = ["summary", "description", "remarks", "gear"].filter((f) => l[f]).map((f) => communityText(l[f], f));
  return { ...summary(d), texts };
}

export function createServer(uiHtml = readFileSync(new URL("../dist/explorer.html", import.meta.url), "utf8")) {
  const server = new McpServer({ name: "spike-camptocamp", version: "0.0.0" });
  const annotations = { readOnlyHint: true, idempotentHint: true, openWorldHint: true };

  server.registerTool("search_routes", { title: "Rechercher des itinéraires", description: "Search Camptocamp routes.", inputSchema: searchShape, annotations },
    async (args) => { const data = await doSearch(args); return { content: [{ type: "text", text: searchText(data) }], structuredContent: data }; });

  server.registerTool("get_route", { title: "Fiche itinéraire", description: "Get one Camptocamp route by id.", inputSchema: { id: z.number().int().positive() }, annotations },
    async ({ id }) => {
      const data = await doGet(id);
      const text = [`# ${data.title} (ID: ${data.id})`, `URL: ${data.url}`, ...data.texts.map((t) => `\n## ${t.field}\n` + frameForModel(t.ast))].join("\n");
      return { content: [{ type: "text", text }], structuredContent: data };
    });

  registerAppTool(server, "show_routes", {
    title: "Afficher dans CampToCamp Explorer",
    description: "Show Camptocamp route search results in the interactive explorer. Same inputs as search_routes.",
    inputSchema: searchShape, annotations,
    _meta: { ui: { resourceUri: UI_URI }, "openai/ui": { entrypoints: [{ type: "global" }] } },
  }, async (args) => {
    const data = await doSearch(args);                   // même handler, même cache
    return { content: [{ type: "text", text: searchText(data) }], structuredContent: data };
  });

  registerAppResource(server, "CampToCamp Explorer", UI_URI, { description: "Explorateur d'itinéraires Camptocamp" },
    async () => ({ contents: [{ uri: UI_URI, mimeType: RESOURCE_MIME_TYPE, text: uiHtml,
      _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] }, prefersBorder: true },
               "openai/ui": { availableDisplayModes: ["inline", "fullscreen"] } } }] }));
  return server;
}
