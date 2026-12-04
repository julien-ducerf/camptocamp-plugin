import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("dist", { recursive: true });
const r = await build({ entryPoints: ["view/main.js"], bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true, write: false });
const js = r.outputFiles[0].text;
const css = readFileSync("node_modules/leaflet/dist/leaflet.css", "utf8").replace(/url\([^)]*\)/g, "none");
// Politique Trusted Types « default » en liste blanche (voir spike carto) : active seulement si l'hôte impose Trusted Types.
const TT = `if(window.trustedTypes&&!trustedTypes.defaultPolicy){var A=new Set(['<svg/>','<v:shape adj="1"/>','<span aria-hidden="true">+</span>','<span aria-hidden="true">&#x2212;</span>']);trustedTypes.createPolicy('default',{createHTML:function(s){return A.has(s)?s:null}})}`;
const html = readFileSync("view/index.html", "utf8")
  .replace("/*__LEAFLET_CSS__*/", () => css).replace("/*__TT__*/", () => TT)
  .replace("/*__BUNDLE__*/", () => js.replace(/<\/script/gi, "<\\/script"));
writeFileSync("src/host-check.html", html);
console.log(JSON.stringify({ htmlBytes: Buffer.byteLength(html) }));
