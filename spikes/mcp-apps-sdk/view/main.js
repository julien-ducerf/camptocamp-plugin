import { App } from "@modelcontextprotocol/ext-apps";
import { renderCommunity } from "./render-community.js";

const app = new App({ name: "camptocamp-explorer-spike", version: "0.0.0" }, {}, { autoResize: true });
const root = document.getElementById("root");
const memo = new Map();      // clé canonique outil+arguments -> Promise<CallToolResult> (anti-doublon côté vue)
let selected = new Set();
let lastResults = null;

const key = (name, args) => name + ":" + JSON.stringify(args, Object.keys(args).sort());
function callOnce(name, args) {
  const k = key(name, args);
  if (!memo.has(k)) memo.set(k, app.callServerTool({ name, arguments: args }).catch((e) => { memo.delete(k); throw e; }));
  return memo.get(k);
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; }
function btn(text, onClick) { const b = el("button", "btn", text); b.type = "button"; b.addEventListener("click", onClick); return b; }

function renderResults(data) {
  lastResults = data;
  root.replaceChildren();
  root.append(el("div", "meta", `${data.total} itinéraires · source camptocamp.org`));
  root.append(el("div", "verify", "Descriptifs Camptocamp — pas les conditions du jour."));
  for (const r of data.items) {
    const card = el("article", "card");
    card.dataset.id = r.id;
    card.append(el("div", "title", (r.title_prefix ? r.title_prefix + " : " : "") + r.title));
    card.append(el("div", "figs", r.elevation_max != null ? `▲ ${r.elevation_max} m` : "▲ —"));
    card.append(btn("Voir la fiche", () => openRoute(r.id)));
    const cb = el("input"); cb.type = "checkbox"; cb.setAttribute("aria-label", "Sélectionner " + r.title);
    cb.addEventListener("change", () => { cb.checked ? selected.add(r) : selected.delete(r); pushContext(); });
    card.prepend(cb);
    root.append(card);
  }
}

async function openRoute(id) {
  const res = await callOnce("get_route", { id });
  const d = res.structuredContent;
  root.replaceChildren();
  root.append(btn("‹ Retour", () => renderResults(lastResults)));
  root.append(el("h2", "route-title", (d.title_prefix ? d.title_prefix + " : " : "") + d.title));
  root.append(el("div", "verify", "Conditions actuelles : non fournies par cet outil."));
  for (const t of d.texts) root.append(renderCommunity(t, { onLink: (url) => app.openLink({ url }) }));
}

// Le contexte transmis au modèle ne contient QUE des champs structurés et l'URL, jamais le texte contributeur.
function pushContext() {
  const content = [...selected].map((r) => ({
    type: "text",
    text: `Itinéraire Camptocamp sélectionné : ID ${r.id}, ${r.url}, activités ${r.activities.join("/")}` +
      (r.elevation_max != null ? `, altitude max ${r.elevation_max} m` : "") + ". Données descriptives, pas de conditions actuelles.",
  }));
  app.updateModelContext({ content, structuredContent: { selected_route_ids: [...selected].map((r) => r.id) } });
}

app.ontoolinput = (p) => { window.__lastToolInput = p.arguments; };
app.ontoolresult = (p) => {
  if (p.structuredContent) {
    // Pré-remplit le mémo : la vue ne relancera pas la recherche que le modèle vient de faire.
    if (window.__lastToolInput) memo.set(key("search_routes", window.__lastToolInput), Promise.resolve(p));
    renderResults(p.structuredContent);
  }
};
await app.connect();
window.__viewReady = true;
