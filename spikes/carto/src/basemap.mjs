// Choix automatique du fond selon la zone, sans sélecteur (décision de Julien, 04/12/2026).
// Règle : on s'appuie sur les régions Camptocamp de type « country » renvoyées avec chaque document,
// pas sur une géométrie de frontière embarquée.
//  - tous les documents affichés en France  -> IGN
//  - tous en Suisse                         -> swisstopo
//  - mélange, autre pays, ou pays inconnu   -> OpenTopoMap (couverture large)
// Puis repli en chaîne si un fond ne charge pas : chaque source n'est essayée qu'une fois par vue.
export const COUNTRY = { FR: 14274, CH: 14067, IT: 14270 }; // ids des régions « country » Camptocamp, relevés sur l'API le 04/12/2026

export function pickBasemap(docs, { franceId = COUNTRY.FR, switzerlandId = COUNTRY.CH } = {}) {
  const countries = docs.map((d) => (d.areas ?? []).filter((a) => a.area_type === "country").map((a) => a.document_id));
  const all = (id) => id != null && countries.length > 0 && countries.every((c) => c.length === 1 && c[0] === id);
  if (all(franceId)) return ["ign", "otm"];
  if (all(switzerlandId)) return ["swisstopo", "otm"];
  return ["otm"];
}
