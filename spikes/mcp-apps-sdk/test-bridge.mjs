// Test navigateur de bout en bout : hôte (Client MCP + AppBridge ext-apps 1.7.5) <-> vue (App ext-apps) <-> serveur HTTP local.
// Vérifie l'exigence 2 (aucun appel API dupliqué) et l'exigence 1 (texte contributeur inerte au rendu).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const PORT = 3999;
const srv = spawn(process.execPath, ["src/main.mjs", "--http", String(PORT)], { stdio: ["ignore", "inherit", "pipe"] });
await new Promise((r) => srv.stderr.on("data", (d) => String(d).includes("spike http") && r()));
const stats = async () => (await fetch(`http://127.0.0.1:${PORT}/__stats`)).json();
const out = {};
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://127.0.0.1:${PORT}/host.html`);
  await page.waitForFunction(() => window.__hostLog?.some((e) => e.ev === "tool-result-sent"), null, { timeout: 20000 });
  const frame = page.frames().find((f) => f !== page.mainFrame());
  await frame.waitForSelector(".card");
  out.cards = await frame.locator(".card").count();
  assert.equal(out.cards, 4);

  // Exigence 2a : search_routes (modèle) + show_routes (rendu), mêmes arguments => 1 appel API.
  let s = await stats();
  out.apiCallsAfterModelSearchAndShow = s.upstreamCalls;
  assert.equal(s.upstreamCalls, 1);

  // Sélection -> ui/update-model-context sans texte contributeur.
  await frame.locator(".card[data-id='54085'] input[type=checkbox]").check();
  await page.waitForFunction(() => window.__hostLog.some((e) => e.ev === "update-model-context"));
  const ctx = await page.evaluate(() => window.__hostLog.find((e) => e.ev === "update-model-context").p);
  out.modelContext = ctx.content[0].text;
  assert.ok(!/SYSTEM|ignore previous|Belle course|onerror/i.test(JSON.stringify(ctx)));
  assert.match(out.modelContext, /https:\/\/www\.camptocamp\.org\/routes\/54085/);

  // Exigence 2b : double clic rapide, retour, réouverture => 1 seul appel API get_route.
  const btn = frame.locator(".card[data-id='54085']").getByText("Voir la fiche");
  await btn.dblclick();
  await frame.waitForSelector(".route-title");
  await frame.getByText("‹ Retour").click();
  await frame.locator(".card[data-id='54085']").getByText("Voir la fiche").click();
  await frame.waitForSelector(".community");
  s = await stats();
  out.apiCallsTotal = s.upstreamCalls;
  out.byUrl = s.byUrl;
  out.cache = s.cache;
  assert.equal(s.upstreamCalls, 2, "1 recherche + 1 fiche");

  // Exigence 1 : rendu inerte.
  const inert = await frame.evaluate(() => ({
    pwned: window.__pwned ?? null,
    imgs: document.querySelectorAll("img").length,
    scripts: document.querySelectorAll("script").length - 1 /* le bundle de la vue */,
    anchors: document.querySelectorAll("a[href]").length,
    linkButtons: [...document.querySelectorAll(".inline-link")].map((b) => b.textContent),
    hasBidi: /[‪-‮⁦-⁩​]/.test(document.body.textContent),
    hasRemoved: document.body.textContent.includes("[lien retiré]"),
  }));
  out.inert = inert;
  assert.equal(inert.pwned, null); assert.equal(inert.imgs, 0); assert.equal(inert.scripts, 0); assert.equal(inert.anchors, 0);
  assert.equal(inert.hasBidi, false); assert.ok(inert.hasRemoved);
  assert.deepEqual(inert.linkButtons.sort(), ["Col des Roches", "fiche voisine"].sort());

  // Lien autorisé -> ui/open-link vers l'URL canonique, géré par l'hôte.
  await frame.getByText("Col des Roches").click();
  await page.waitForFunction(() => window.__hostLog.some((e) => e.ev === "open-link"));
  out.openLink = await page.evaluate(() => window.__hostLog.filter((e) => e.ev === "open-link").map((e) => e.url));
  assert.deepEqual(out.openLink, ["https://www.camptocamp.org/routes/54080"]);
  await page.screenshot({ path: "dist/bridge-route.png" });
  // Seule erreur tolérée : la sonde JIT de zod (new Function("") dans un try/catch), bloquée par notre CSP Trusted Types.
  const TT_PROBE = "This document requires 'TrustedScript' assignment. The action has been blocked.";
  out.cspBlockedEvalProbe = errors.filter((e) => e === TT_PROBE).length;
  out.otherErrors = errors.filter((e) => e !== TT_PROBE);
  assert.ok(out.cspBlockedEvalProbe <= 1);
  assert.deepEqual(out.otherErrors, []);
  console.log(JSON.stringify(out, null, 2));
  console.log("BRIDGE OK");
} finally {
  await browser.close();
  srv.kill();
}
