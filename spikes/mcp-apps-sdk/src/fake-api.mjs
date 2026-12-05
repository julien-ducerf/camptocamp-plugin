// Faux client API Camptocamp : fixtures en mémoire + compteur d'appels « réseau ».
// Simule la latence pour rendre visibles les appels concurrents.
import { SEARCH, ROUTES } from "./fixtures.mjs";

export const stats = { upstreamCalls: 0, byUrl: {} };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function apiGet(url) {
  stats.upstreamCalls += 1;
  stats.byUrl[url] = (stats.byUrl[url] ?? 0) + 1;
  await sleep(120);
  const u = new URL(url);
  if (u.pathname === "/routes") return structuredClone(SEARCH);
  const m = u.pathname.match(/^\/routes\/(\d+)$/);
  if (m && ROUTES[m[1]]) return structuredClone(ROUTES[m[1]]);
  throw new Error(`Camptocamp API error: 404 for ${u.pathname}`);
}
