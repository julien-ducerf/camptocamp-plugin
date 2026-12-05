/* Prototype haute fidélité CampToCamp Explorer v2 — local, sans réseau, données réelles uniquement.
   Ce fichier est un outil de conception : il utilise des gabarits HTML statiques sur des données de confiance.
   Le produit, lui, rend tout texte Camptocamp par createElement/textContent (voir doc 10). */
const D = window.C2C;
const $ = (s, r = document) => r.querySelector(s);
const nf = new Intl.NumberFormat("fr-FR");
const m = (v) => (typeof v === "number" ? nf.format(v) + " m" : "—");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const byId = (id) => D.routes.find((r) => r.id === id);

/* ---------- icônes (traits fins, monochromes) ---------- */
const P = {
  ski: '<path d="M4 20l16-6M7 9.5l4 2.5 2.5-3.5M13 5.5a1.5 1.5 0 1 0 0-.01M10 12l-1.5 5"/>',
  peak: '<path d="M3 19l6.5-11 3.5 6 2-3 6 8z"/><path d="M8 11.5l1.5 1.2 1.5-1.2"/>',
  hut: '<path d="M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5"/>',
  access: '<path d="M6 20V5h6.5a4 4 0 0 1 0 8H6"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  up: '<path d="M4 18l6-7 4 4 6-8"/><path d="M15 7h5v5"/>',
  alt: '<path d="M12 4v16M8 8l4-4 4 4"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2l-1.8 4.8-4.8 1.8 1.8-4.8z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/>',
  layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  compare: '<path d="M8 4v16M16 4v16M4 8h4M16 16h4M4 16h4M16 8h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.5a3 3 0 0 1 0 5.8M17.5 19a5 5 0 0 0-2-4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
};
const I = (n, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const WPT = { summit: ["peak", "Sommet"], hut: ["hut", "Refuge"], access: ["access", "Accès"] };

/* ---------- motif de marque (identique partout : ce n'est PAS un relief réel) ---------- */
const MOTIF = `<svg class="motif" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#C5F23C" stroke-width="1.2">
${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M-10 ${40 + i * 12} L30 ${18 + i * 12} L55 ${32 + i * 12} L85 ${8 + i * 12} L120 ${34 + i * 12} L150 ${20 + i * 12} L210 ${44 + i * 12}"/>`).join("")}</g></svg>`;

function vis(r, { sel = false, small = false, lic = false } = {}) {
  return `<div class="vis">${MOTIF}<span class="act" title="Ski de randonnée">${I("ski")}</span>
    ${sel !== null ? `<span class="sel"><span class="check ${sel ? "on" : ""}" role="checkbox" aria-checked="${sel}" aria-label="Sélectionner ${esc(r.title)}"></span></span>` : ""}
    <span class="alt"><small>Altitude max</small>${m(r.elevation_max)}</span>
    ${lic ? `<span class="lic">Visuel CampToCamp Explorer</span>` : ""}</div>`;
}
const tags = (r, n = 3) => r.ratings.slice(0, n).map(([k, v]) => `<span class="tag" title="${esc(k)}">${esc(v)}</span>`).join("");

/* ---------- état ---------- */
const S = { screen: "inline", dark: false, selected: new Set([1944775, 54085]), current: 54085, panel: true, sheet: "peek", apiLoaded: new Set(["search"]) };
function apiCount() { return S.apiLoaded.size; }
function loadDetail(id) { S.apiLoaded.add("route:" + id); }  // un seul appel par fiche (cache serveur + mémo de vue)

/* ---------- projection (EPSG:3857 -> pixels) ---------- */
function fit(points, w, h, pad) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const sx = (w - pad.l - pad.r) / Math.max(maxx - minx, 1), sy = (h - pad.t - pad.b) / Math.max(maxy - miny, 1);
  const s = Math.min(sx, sy);
  const ox = pad.l + (w - pad.l - pad.r - (maxx - minx) * s) / 2, oy = pad.t + (h - pad.t - pad.b - (maxy - miny) * s) / 2;
  return { s, px: ([x, y]) => [ox + (x - minx) * s, oy + (maxy - y) * s] };
}
function scaleBar(s) { // mètres au sol pour 100 px, à la latitude de la Vanoise (facteur cos φ)
  const ground = (100 / s) * Math.cos((45.4 * Math.PI) / 180);
  const nice = [1000, 2000, 5000, 10000, 20000].find((v) => v >= ground * 0.6) ?? 20000;
  const px = (nice / Math.cos((45.4 * Math.PI) / 180)) * s;
  return `<div class="scale">${nice >= 1000 ? nice / 1000 + " km" : nice + " m"}<i style="width:${px.toFixed(0)}px"></i></div>`;
}
function mapLayer(w, h, pad, { showWpts = true, compact = false, focus = false } = {}) {
  const cur = byId(S.current);
  // Vue d'ensemble : cadrage sur tous les repères. Fiche : cadrage sur l'itinéraire et ses points de passage.
  const pts = focus && cur ? [cur.geom, ...cur.waypoints.map((x) => x.geom)] : D.routes.map((r) => r.geom);
  const f = fit(pts, w, h, pad);
  let html = `<div class="grid"></div>`;
  if (showWpts && cur) for (const wp of cur.waypoints) {
    const [x, y] = f.px(wp.geom);
    if (wp.geom[0] === cur.geom[0] && wp.geom[1] === cur.geom[1]) continue;
    html += `<div class="wpt" style="left:${x}px;top:${y}px"><i>${I(WPT[wp.type][0], "ic")}</i>${compact ? "" : `<span><b>${esc(wp.title)}</b><br>${m(wp.elevation)}</span>`}</div>`;
  }
  for (const r of D.routes) {
    const [x, y] = f.px(r.geom);
    const on = r.id === S.current, sel = S.selected.has(r.id);
    if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
    html += `<button class="pin ${on ? "on" : ""} ${sel ? "sel" : ""}" style="left:${x}px;top:${y}px" data-pick="${r.id}" aria-label="${esc(r.title)}, ${m(r.elevation_max)}"><span class="b"><span class="d">${I("ski", "ic")}</span>${m(r.elevation_max)}</span><span class="t"></span></button>`;
  }
  return html + scaleBar(f.s);
}
const FONDNOTE = `<div class="fondnote"><b>Maquette :</b> repères et points de passage aux coordonnées réelles Camptocamp. Le fond topographique (IGN Plan, OSM…) n'est pas chargé ici.</div>`;
const ATTR = `<div class="attr">Données © contributeurs Camptocamp · fond : à définir (D-C1)</div>`;

/* ---------- écrans ---------- */
function screenInline() {
  return `<div class="chat"><div class="thread">
  <div class="u">Je cherche des idées de ski de rando en Vanoise pour fin mars, pas au-dessus de 4.1 en Toponeige. Tu as quoi ?</div>
  <div class="toolchip">${I("search")} CampToCamp · search_routes, show_routes</div>
  <div class="inlinew">
    <div class="inlinehead"><div><h3>Ski de randonnée · Vanoise</h3><div class="prov">4 sur ${D.search.total} itinéraires · camptocamp.org · ${D.search.fetchedAt}</div></div>
      <button class="btn primary sm" data-go="explorer">${I("pin")} Voir sur la carte</button></div>
    <div class="carousel">${D.routes.map((r) => `<article class="rcard ${S.selected.has(r.id) ? "on" : ""}" data-open="${r.id}">
      ${vis(r, { sel: S.selected.has(r.id) })}
      <div class="body"><div class="pre">${esc(r.prefix || "Itinéraire")}</div><div class="ttl">${esc(r.title)}</div>
      <div class="figs"><span>D+ <b>${m(r.height_diff_up)}</b></span></div><div style="display:flex;gap:4px;flex-wrap:wrap">${tags(r)}</div></div></article>`).join("")}</div>
    <div class="inlinefoot"><span class="prov">${I("info", "ic")} Descriptifs Camptocamp, pas les conditions du jour.</span><span class="prov">2 sélectionnés · transmis à l'assistant</span></div>
  </div>
  <div class="a"><p>Camptocamp recense ${D.search.total} itinéraires de ski de rando en Vanoise ; voici les 4 premiers. Trois sont cotés <b>4.1</b>, un <b>3.1</b> (Pointe de Claret). Je ne peux pas filtrer directement sur la cotation Toponeige : je l'ai vérifiée dans les résultats.</p>
  <p><b>Ce que Camptocamp ne dit pas :</b> l'état de la neige fin mars. Bulletin d'avalanche et météo à consulter avant de partir.</p></div>
  </div><div class="composer"><span class="ctx"><i></i>2 itinéraires sélectionnés</span><span>Demander à l'assistant…</span></div></div>`;
}

function hostbar(title) { return `<div class="hostbar"><span>${title}</span><span class="x" data-go="inline" aria-label="Fermer">${I("close")}</span></div>`; }

function explorerDesktop({ detail = false } = {}) {
  const cur = byId(S.current);
  const W = 1240, H = 780 - 44;
  const pad = detail ? { l: S.panel ? 430 : 120, r: 540, t: 160, b: 140 } : { l: S.panel ? 420 : 80, r: 80, t: 130, b: 240 };
  const list = D.routes.map((r) => `<div class="litem ${r.id === S.current ? "on" : ""}" data-pick="${r.id}">
      ${vis(r, { sel: null })}<div class="meta"><div class="row"><div><div class="pre">${esc(r.prefix || "Itinéraire")}</div><div class="ttl" style="font-size:15px">${esc(r.title)}</div></div>
      <span class="check ${S.selected.has(r.id) ? "on" : ""}" data-toggle="${r.id}" role="checkbox" aria-checked="${S.selected.has(r.id)}" aria-label="Sélectionner"></span></div>
      <div class="figs"><span>D+ <b>${m(r.height_diff_up)}</b></span></div><div style="display:flex;gap:4px;flex-wrap:wrap">${tags(r, 2)}</div></div></div>`).join("");
  const n = S.selected.size;
  return `<div class="full">${hostbar("CampToCamp Explorer · plein écran")}
  <div class="map">${mapLayer(W, H, pad, { showWpts: detail, focus: detail })}${detail ? "" : FONDNOTE}${ATTR}
    <div class="ctrls"><button class="round light" aria-label="Zoom avant">${I("plus")}</button><button class="round light" aria-label="Zoom arrière">${I("minus")}</button><button class="round light" aria-label="Recentrer sur les résultats">${I("locate")}</button><button class="round light" aria-label="Fond de carte">${I("layers")}</button></div></div>
  <div class="topbar"><div class="search">${I("search")}<span class="q">Vanoise<small>Ski de randonnée · ${D.search.total} itinéraires</small></span><button class="round" aria-label="Modifier la recherche">${I("arrow")}</button></div>
    <div class="chips"><button class="chip" aria-pressed="false">${I("alt")} Altitude</button><button class="chip" aria-pressed="false">${I("up")} Dénivelé</button><button class="chip" aria-pressed="false">${I("compass")} Orientation</button><button class="chip" aria-pressed="true">${I("filter")} Filtres · 0</button></div></div>
  <aside class="panel ${S.panel ? "" : "closed"}"><div class="ph"><h2>Résultats</h2><span class="prov">4 sur ${D.search.total} · <a href="#" data-panel>replier</a></span></div><div class="list">${list}</div>
    <div style="padding:10px 14px;border-top:1px solid var(--line)" class="prov">Source : camptocamp.org · consulté à ${D.search.fetchedAt} · <b>Descriptifs, pas les conditions du jour</b></div>
    ${n ? `<div class="tray"><span class="n">${n} sélectionné${n > 1 ? "s" : ""}</span><span style="flex:1"></span><button class="btn sm" data-go="compare">${I("compare")} Comparer</button><button class="btn sm primary" data-go="prep">${I("spark")} Préparer</button></div>` : ""}</aside>
  ${detail ? detailPanel(cur) : floatCard(cur)}
  </div>`;
}
function floatCard(r) {
  return `<div class="float desk">${vis(r, { sel: S.selected.has(r.id) })}<div style="display:flex;flex-direction:column;gap:6px;min-width:0">
    <div class="pre">${esc(r.prefix || "Itinéraire")}</div><div class="ttl" style="font-size:18px">${esc(r.title)}</div>
    <div class="figs"><span>▲ <b>${m(r.elevation_max)}</b></span><span>D+ <b>${m(r.height_diff_up)}</b></span><span>Orient. <b>${r.detail?.orientations?.join(", ") ?? "—"}</b></span></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap">${tags(r)}</div>
    <div class="acts" style="margin-top:4px"><button class="btn primary sm" data-detail="${r.id}">Voir la fiche ${I("arrow")}</button><button class="btn sm" data-toggle="${r.id}">${S.selected.has(r.id) ? "Sélectionné ✓" : "Sélectionner"}</button></div></div></div>`;
}
function kpis(r) {
  const k = [["Altitude max", m(r.elevation_max)], ["Altitude min", r.detail ? m(r.detail.elevation_min) : null], ["Dénivelé +", m(r.height_diff_up)],
    ["Orientation", r.detail?.orientations?.join(", ") ?? null], ...r.ratings.map(([a, b]) => [a, b])];
  return `<div class="kpis">${k.map(([a, b]) => `<div class="kpi ${b == null ? "na" : ""}"><small>${a}</small><b>${b == null ? "Non renseigné" : esc(b)}</b></div>`).join("")}</div>`;
}
function detailBody(r) {
  return `<div class="pre">${esc(r.prefix || "Itinéraire")} · Ski de randonnée</div><h2>${esc(r.title)}</h2>
  ${kpis(r)}
  <div class="verify">${I("warn")}<div><b>Conditions actuelles : non fournies.</b> À vérifier avant de partir : bulletin d'avalanche, météo, accès, refuges.</div></div>
  <div class="sec"><h4>Descriptif (historique)</h4>${r.detail ? `<div class="quote"><div class="lbl">Texte rédigé par la communauté Camptocamp</div>${esc(r.detail.summary)}</div>` : `<div class="prov">Résumé non chargé dans la maquette pour cet itinéraire.</div>`}</div>
  <div class="sec"><h4>Points de passage</h4><div class="wlist">${r.waypoints.map((w) => `<div>${I(WPT[w.type][0])}<span><b>${esc(w.title)}</b> · ${WPT[w.type][1]} · ${m(w.elevation)}</span></div>`).join("")}</div></div>
  <div class="prov">Source : <a href="#">camptocamp.org/routes/${r.id}</a> ${I("ext", "ic")} · ${r.has_geom_detail ? "Tracé disponible sur Camptocamp (affichage prévu en V2)" : "Pas de tracé sur Camptocamp"}</div>`;
}
function detailPanel(r) {
  return `<aside class="detail"><div style="display:flex;justify-content:space-between;padding:12px 12px 0"><button class="btn sm ghost" data-back>${I("back")} Carte</button><button class="round light" aria-label="Ouvrir sur camptocamp.org">${I("ext")}</button></div>
  <div class="hero">${vis(r, { sel: S.selected.has(r.id) })}</div><div class="in">${detailBody(r)}</div>
  <div class="stickyacts"><button class="btn sm ${S.selected.has(r.id) ? "dark" : ""}" data-toggle="${r.id}">${S.selected.has(r.id) ? "Sélectionné ✓" : "Sélectionner"}</button><button class="btn sm" data-go="compare">${I("compare")} Comparer</button><span style="flex:1"></span><button class="btn sm primary" data-go="prep">${I("spark")} Préparer la sortie</button></div></aside>`;
}

function explorerMobile({ expanded = false } = {}) {
  const r = byId(S.current);
  const W = 390, H = 800;
  const map = expanded ? "" : mapLayer(W, H, { l: 50, r: 50, t: 200, b: 330 }, { showWpts: false });
  const idx = D.routes.findIndex((x) => x.id === r.id);
  const sheet = expanded
    ? `<div class="sheet expanded"><div class="grab" data-sheet></div><div style="display:flex;justify-content:space-between"><button class="btn sm ghost" data-sheet>${I("back")} Carte</button><button class="round light" aria-label="camptocamp.org">${I("ext")}</button></div>
       ${vis(r, { sel: S.selected.has(r.id) })}<div style="display:flex;flex-direction:column;gap:12px">${detailBody(r)}</div>
       <div class="acts" style="position:sticky;bottom:0;background:var(--surface);padding-top:8px"><button class="btn sm" data-go="compare">Comparer</button><button class="btn sm primary" data-go="prep">${I("spark")} Préparer</button></div></div>`
    : `<div class="sheet peek"><div class="grab" data-sheet></div><div class="row1">${vis(r, { sel: S.selected.has(r.id) })}<div style="min-width:0;display:flex;flex-direction:column;gap:4px">
       <div class="pre">${esc(r.prefix || "Itinéraire")}</div><div class="ttl">${esc(r.title)}</div><div class="figs"><span>D+ <b>${m(r.height_diff_up)}</b></span></div><div style="display:flex;gap:4px">${tags(r, 2)}</div></div></div>
       <div class="acts"><button class="btn sm" data-toggle="${r.id}">${S.selected.has(r.id) ? "Sélectionné ✓" : "Sélectionner"}</button><button class="btn sm primary" data-sheet>Voir la fiche</button></div>
       <div class="m-pager">${D.routes.map((x, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("")}</div><div class="prov" style="text-align:center">Descriptifs Camptocamp, pas les conditions du jour</div></div>`;
  return `<div class="phone"><div class="status">9:41</div>${hostbar("CampToCamp Explorer")}<div class="map">${map}${ATTR}</div>
    ${expanded ? "" : `<div class="m-top"><div class="search">${I("search")}<span class="q">Vanoise<small>${D.search.total}</small></span></div><button class="round light" aria-label="Liste">${I("list")}</button></div>
    <div class="m-chips"><button class="chip" aria-pressed="false">Altitude</button><button class="chip" aria-pressed="false">Dénivelé</button><button class="chip" aria-pressed="false">Orientation</button></div>`}
    ${sheet}</div>`;
}

function screenCompare() {
  const rs = [...S.selected].map(byId);
  const max = (k) => Math.max(...rs.map((r) => r[k] ?? 0));
  const rows = (r) => [
    ["Altitude max", m(r.elevation_max), r.elevation_max / max("elevation_max")],
    ["Dénivelé +", m(r.height_diff_up), r.height_diff_up / max("height_diff_up")],
    ["Altitude min", r.detail ? m(r.detail.elevation_min) : "—"], ["Orientation", r.detail?.orientations?.join(", ") ?? "—"],
    ...r.ratings.map(([a, b]) => [a, b]),
    ["Points de passage", r.waypoints.length + " associés"], ["Tracé", r.has_geom_detail ? "Sur Camptocamp (V2)" : "—"]];
  return `<div class="full">${hostbar("CampToCamp Explorer · comparaison")}<div class="cmp">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px"><div><button class="btn sm ghost" data-go="explorer">${I("back")} Carte</button><h2>Comparer ${rs.length} itinéraires</h2><div class="prov">Données Camptocamp déjà chargées · aucun appel supplémentaire · — = non renseigné</div></div>
    <button class="btn primary" data-go="prep">${I("spark")} Demander une analyse à l'assistant</button></div>
    <div class="minimap">${miniMap(rs)}</div>
    <div class="cmpgrid" style="grid-template-columns:repeat(${rs.length},1fr)">${rs.map((r) => `<div class="ccol">${vis(r, { sel: true })}<span class="num">${rs.indexOf(r) + 1}</span><div style="padding:0 6px"><div class="pre">${esc(r.prefix || "Itinéraire")}</div><div class="ttl">${esc(r.title)}</div></div>
      ${rows(r).map(([a, b, p]) => `<div class="crow"><small>${a}</small><div><b>${esc(b)}</b>${p != null ? `<div class="bar"><i style="width:${(p * 100).toFixed(0)}%"></i></div>` : ""}</div></div>`).join("")}</div>`).join("")}
    </div><div class="verify" style="margin-top:16px">${I("warn")}<div>La comparaison porte sur les descriptifs. Les conditions du jour (neige, avalanche, météo) ne sont pas fournies et peuvent tout changer.</div></div></div></div>`;
}

function miniMap(rs) {
  const f = fit(rs.map((r) => r.geom), 1180, 170, { l: 80, r: 80, t: 50, b: 40 });
  return `<div class="grid"></div>` + rs.map((r, i) => { const [x, y] = f.px(r.geom);
    return `<span class="pin on" style="left:${x}px;top:${y}px"><span class="b"><span class="d">${i + 1}</span>${esc(r.prefix || r.title)} · ${m(r.elevation_max)}</span><span class="t"></span></span>`; }).join("") + scaleBar(f.s) + `<div class="attr">Positions Camptocamp · fond non chargé (maquette)</div>`;
}
function screenPrep() {
  const r = byId(54085);
  return `<div class="chat" style="width:820px"><div class="thread">
  <div class="draft"><div class="lbl">Brouillon envoyé depuis l'Explorer · à relire</div>Aide-moi à préparer une sortie sur ${esc(r.prefix)}, ${esc(r.title)} (camptocamp.org/routes/${r.id}). Date prévue : fin mars, à préciser. Groupe : 2 personnes, bon niveau. Matériel glacier : oui.</div>
  <div class="toolchip">${I("spark")} L'assistant utilise la fiche déjà chargée · 0 appel supplémentaire</div>
  <div class="a"><p>Voici une première préparation à partir de la fiche Camptocamp. Il me manque la <b>date exacte</b> : les conditions changent d'un jour à l'autre et Camptocamp ne les fournit pas.</p>
  <div class="blocks">
    <div class="blk"><h5>Ce que Camptocamp indique</h5><ul><li>Altitude max ${m(r.elevation_max)}, min ${m(r.detail.elevation_min)}, D+ ${m(r.height_diff_up)}</li><li>Toponeige 4.1, exposition E2, S4 · AD, orientation NW</li><li>Glacier « souvent très crevassé » (texte communautaire)</li></ul></div>
    <div class="blk"><h5>Ce qui manque ou a vieilli</h5><ul><li>Enneigement et état du glacier fin mars</li><li>Sorties récentes : non consultées</li><li>Durée : non renseignée dans les données consultées</li></ul></div>
    <div class="blk"><h5>À vérifier avant de partir</h5><ul><li>Bulletin d'avalanche la veille et le matin</li><li>Météo et isotherme</li><li>Accès routier et ouverture du refuge du Mont Pourri</li></ul></div>
    <div class="blk"><h5>Décision prudente</h5><ul><li>Plan B à moindre exposition si le bulletin est défavorable</li><li>Matériel et compétences de progression glaciaire requis</li></ul></div>
  </div><p style="margin-top:10px">Tu veux que je prépare un horaire de départ une fois la date fixée ?</p></div>
  <div class="inlinew vsm" style="border:1px solid var(--line);border-radius:20px;padding:12px;display:grid;grid-template-columns:110px 1fr;gap:12px">${vis(r, { sel: null })}
    <div><div class="pre">Brief de sortie · à compléter</div><div class="ttl">${esc(r.prefix)} · ${esc(r.title)}</div>
    <div class="prep" style="margin-top:8px"><label class="field"><span class="lab">${I("cal")} Date</span><span class="in2 ph">jj/mm/aaaa</span></label><label class="field"><span class="lab">${I("users")} Groupe</span><span class="in2">2 · bon niveau</span></label></div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn sm primary">${I("spark")} Mettre à jour la préparation</button><button class="btn sm">Ajouter un plan B</button></div></div></div>
  </div><div class="composer"><span class="ctx"><i></i>Mont Pourri · Versant W</span><span>Demander à l'assistant…</span></div></div>`;
}

function screenStates() {
  return `<div class="states">
  <div class="state"><h3>Chargement</h3><div class="skel" style="height:120px"></div><div class="skel" style="height:14px;width:70%"></div><div class="skel" style="height:14px;width:40%"></div><div class="prov">Le bouton cliqué reste désactivé jusqu'à la réponse (pas de second appel).</div></div>
  <div class="state"><h3>${I("warn")} Camptocamp ne répond pas</h3><p style="margin:0">Le délai est dépassé. Aucune donnée n'est affichée à la place, et rien n'est réessayé automatiquement.</p><div><button class="btn primary sm">${I("refresh")} Réessayer</button></div><div class="prov">Un clic = un essai. Les erreurs ne sont jamais mises en cache.</div></div>
  <div class="state"><h3>Aucun itinéraire</h3><p style="margin:0">Camptocamp ne renvoie aucun itinéraire pour ces critères (exemple : activité « cascade de glace », zone « Vanoise »).</p><div style="display:flex;gap:8px"><button class="btn sm">Changer d'activité</button><button class="btn sm">Élargir la zone</button></div></div>
  <div class="state"><h3>${I("pin")} Lieu interprété approximativement</h3><p style="margin:0">Zone retenue : <b>Vanoise</b> (correspondance approximative). Les résultats peuvent déborder de la zone voulue.</p><div><button class="btn sm">Préciser le lieu</button></div><div class="prov">Dépend du lot B-05 (resolved_location).</div></div>
  <div class="state"><h3>Pas de position sur Camptocamp</h3><p style="margin:0">L'itinéraire apparaît dans la liste, sans repère sur la carte. Aucune position n'est estimée.</p></div>
  <div class="state"><h3>Pas de photo</h3><div style="display:grid;grid-template-columns:150px 1fr;gap:12px;align-items:center">${vis(D.routes[1], { sel: null })}<p style="margin:0;font-size:14px">Le visuel de marque remplace la photo : même cadre, même hiérarchie, altitude réelle mise en avant. Avec une photo sous licence, le crédit (auteur, licence) s'affiche sur l'image.</p></div></div>
  </div>`;
}

const SCREENS = {
  inline: ["Résultats dans la conversation", screenInline],
  explorer: ["Explorer · Desktop", () => explorerDesktop()],
  fiche: ["Fiche · Desktop", () => { loadDetail(S.current); return explorerDesktop({ detail: true }); }],
  mobile: ["Explorer · mobile", () => explorerMobile()],
  "fiche-m": ["Fiche · mobile", () => { loadDetail(S.current); return explorerMobile({ expanded: true }); }],
  compare: ["Comparaison", screenCompare],
  prep: ["Préparation", screenPrep],
  states: ["États", screenStates],
};

function render() {
  document.documentElement.classList.toggle("dark", S.dark);
  $("#nav").innerHTML = Object.entries(SCREENS).map(([k, [l]]) => `<button data-go="${k}" aria-pressed="${S.screen === k}">${l}</button>`).join("") +
    `<span class="sp"></span><button data-dark aria-pressed="${S.dark}">Mode sombre</button><span class="api">API Camptocamp : <b>${apiCount()}</b> appel${apiCount() > 1 ? "s" : ""}</span>`;
  $("#stage").innerHTML = SCREENS[S.screen][1]();
  $(".api b").textContent = apiCount();
  location.hash = `s=${S.screen}${S.dark ? "&dark=1" : ""}`;
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-go],[data-pick],[data-toggle],[data-detail],[data-back],[data-sheet],[data-panel],[data-dark],[data-open]");
  if (!t) return; e.preventDefault();
  if (t.dataset.go) { S.screen = t.dataset.go; S.sheet = "peek"; }
  else if (t.dataset.pick) { S.current = +t.dataset.pick; if (S.screen === "fiche") loadDetail(S.current); }
  else if (t.dataset.toggle) { const id = +t.dataset.toggle; S.selected.has(id) ? S.selected.delete(id) : S.selected.size < 4 && S.selected.add(id); }
  else if (t.dataset.detail) { S.current = +t.dataset.detail; S.screen = "fiche"; }
  else if (t.dataset.open) { S.current = +t.dataset.open; S.screen = "fiche"; }
  else if ("back" in t.dataset) S.screen = "explorer";
  else if ("sheet" in t.dataset) S.screen = S.screen === "fiche-m" ? "mobile" : "fiche-m";
  else if ("panel" in t.dataset) S.panel = !S.panel;
  else if ("dark" in t.dataset) S.dark = !S.dark;
  render();
});
const h = new URLSearchParams(location.hash.slice(1));
if (h.get("s") && SCREENS[h.get("s")]) S.screen = h.get("s");
S.dark = h.get("dark") === "1";
render();
