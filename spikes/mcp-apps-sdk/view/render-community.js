// Rendu DOM de l'AST de texte contributeur produit par le serveur.
// Aucune chaîne n'est jamais interprétée comme HTML : uniquement createElement + textContent.
// Les liens ne sont pas des <a href> : ce sont des boutons qui demandent à l'hôte d'ouvrir l'URL (ui/open-link),
// après une seconde vérification côté vue (https + hôte autorisé).
const ALLOWED = new Set(["www.camptocamp.org", "camptocamp.org"]);
export function isAllowedUrl(href) {
  try { const u = new URL(href); return u.protocol === "https:" && ALLOWED.has(u.hostname); } catch { return false; }
}
export function renderCommunity(textObj, { onLink }) {
  const box = document.createElement("blockquote");
  box.className = "community";
  const label = document.createElement("div");
  label.className = "community-label";
  label.textContent = "Texte rédigé par la communauté Camptocamp" + (textObj.truncated ? " (tronqué)" : "");
  box.append(label);
  let list = null;
  for (const block of textObj.ast ?? []) {
    const el = document.createElement(block.type === "li" ? "li" : block.type === "h" ? "strong" : "p");
    for (const i of block.inlines ?? []) {
      if (i.t === "link" && isAllowedUrl(i.href)) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "inline-link"; b.textContent = String(i.v);
        b.addEventListener("click", () => onLink(i.href));
        el.append(b);
      } else if (i.t === "image") {
        el.append(document.createTextNode(`[image : ${String(i.v)}]`));
      } else {
        el.append(document.createTextNode(String(i.v ?? "")));
      }
    }
    if (block.type === "li") { if (!list) { list = document.createElement("ul"); box.append(list); } list.append(el); }
    else { list = null; box.append(el); }
  }
  return box;
}
