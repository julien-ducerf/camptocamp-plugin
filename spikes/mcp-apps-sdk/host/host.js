// Hôte MCP Apps minimal (navigateur) : vrai client MCP + AppBridge du SDK ext-apps.
// Il joue aussi le « modèle » : il appelle show_routes comme le ferait l'assistant.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";

const log = (window.__hostLog = []);
const client = new Client({ name: "spike-host", version: "0.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", location.href)));

const { tools } = await client.listTools();
const show = tools.find((t) => t.name === "show_routes");
const uri = show._meta.ui.resourceUri;
const res = await client.readResource({ uri });
const html = res.contents[0].text;
log.push({ ev: "resource", mimeType: res.contents[0].mimeType, bytes: html.length });

const iframe = document.createElement("iframe");
iframe.setAttribute("sandbox", "allow-scripts");
iframe.style.cssText = "width:420px;height:640px;border:1px solid #999";
document.body.append(iframe);

const bridge = new AppBridge(client, { name: "spike-host", version: "0.0.0" },
  { openLinks: {}, serverTools: {}, updateModelContext: { text: {} }, message: { text: {} } });
bridge.onopenlink = async ({ url }) => { log.push({ ev: "open-link", url }); return {}; };
bridge.onupdatemodelcontext = async (p) => { log.push({ ev: "update-model-context", p }); return {}; };
bridge.onmessage = async (p) => { log.push({ ev: "message", p }); return {}; };

const args = { location: "Vanoise", activities: ["skitouring"], limit: 4 };
bridge.oninitialized = async () => {
  log.push({ ev: "view-initialized" });
  // Le « modèle » fait une recherche puis demande l'affichage : 2 appels d'outil, 1 seul appel API attendu.
  await client.callTool({ name: "search_routes", arguments: args });
  const result = await client.callTool({ name: "show_routes", arguments: args });
  await bridge.sendToolInput({ arguments: args });
  await bridge.sendToolResult(result);
  log.push({ ev: "tool-result-sent" });
};
iframe.srcdoc = html;
await new Promise((r) => iframe.addEventListener("load", r, { once: true }));
await bridge.connect(new PostMessageTransport(iframe.contentWindow, iframe.contentWindow));
window.__hostReady = true;
