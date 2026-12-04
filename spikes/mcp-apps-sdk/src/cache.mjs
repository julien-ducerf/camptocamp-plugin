// Coalescence des requêtes identiques en vol + cache mémoire court (TTL, taille bornée).
// Aucune persistance : la donnée Camptocamp reste une source externe.
export function createCachedFetcher(fetcher, { ttlMs = 120_000, maxEntries = 200, now = () => Date.now() } = {}) {
  const inflight = new Map(); // url -> Promise
  const store = new Map();    // url -> { value, expires } (ordre d'insertion = LRU)
  const metrics = { hits: 0, coalesced: 0, misses: 0 };

  async function get(url) {
    const hit = store.get(url);
    if (hit && hit.expires > now()) {
      store.delete(url); store.set(url, hit); // rafraîchit l'ordre LRU
      metrics.hits += 1;
      return structuredClone(hit.value);
    }
    if (inflight.has(url)) { metrics.coalesced += 1; return structuredClone(await inflight.get(url)); }
    metrics.misses += 1;
    const p = (async () => fetcher(url))();
    inflight.set(url, p);
    try {
      const value = await p;
      store.set(url, { value, expires: now() + ttlMs });
      while (store.size > maxEntries) store.delete(store.keys().next().value);
      return structuredClone(value);
    } finally {
      inflight.delete(url); // une erreur n'est jamais mise en cache
    }
  }
  return { get, metrics, clear: () => store.clear() };
}

// Clé canonique : paramètres triés, valeurs vides retirées -> deux appels équivalents = une seule URL.
export function canonicalUrl(base, path, params) {
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => [k, Array.isArray(v) ? [...v].sort().join(",") : String(v)])
    .sort(([a], [b]) => a.localeCompare(b));
  const qs = new URLSearchParams(entries).toString();
  return `${base}${path}${qs ? "?" + qs : ""}`;
}
