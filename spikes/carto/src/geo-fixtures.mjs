// Coordonnées RÉELLES relevées sur l'API Camptocamp v6 le 04/12/2026 (GET /routes/{id}?l=fr), en EPSG:3857.
// Rien n'est estimé : un document sans géométrie n'a pas de repère.
// `geom` de l'itinéraire = point fourni par Camptocamp (pour 1944775 et 1525817 il coïncide avec le sommet ;
// pour 54085 il diffère du sommet : sa sémantique exacte n'est pas documentée, d'où l'affichage « point de l'itinéraire »).
export const ROUTE_POINTS = {
  1944775: { geom: [735378.78257, 5682989.905806], has_geom_detail: false,
    waypoints: [{ id: 43784, title: "Croix des Verdons / Dent de Burgin", type: "summit", elevation: 2739, geom: [735378.7825701821, 5682989.905806118] }] },
  1618656: { geom: [769755.09288, 5671547.746286], has_geom_detail: false,
    waypoints: [
      { id: 1618655, title: "Roc de Burel", type: "summit", elevation: 3075, geom: [770017.993839, 5671985.337388] },
      { id: 104200, title: "Refuge de Vallonbrun", type: "hut", elevation: 2272, geom: [772247.0186844775, 5670491.733368234] },
      { id: 104572, title: "Lanslevillard - Le Mas", type: "access", elevation: 1650, geom: [771605.0391810723, 5668320.589301188] }] },
  1525817: { geom: [776020.638103, 5675521.505958], has_geom_detail: false,
    waypoints: [
      { id: 42122, title: "Pointe de Claret", type: "summit", elevation: 3355, geom: [776020.6381028782, 5675521.505958128] },
      { id: 44687, title: "Aiguille de Méan Martin", type: "summit", elevation: 3278, geom: [776820.8026027003, 5677936.45704613] },
      { id: 104089, title: "Refuge de la Femma", type: "hut", elevation: 2352, geom: [771352.380833, 5678810.119145] },
      { id: 104510, title: "Termignon", type: "access", elevation: 1300, geom: [758913.5040357314, 5665198.215620366] }] },
  54085: { geom: [760097.1270748401, 5707134.206674027], has_geom_detail: true,
    waypoints: [
      { id: 37916, title: "Mont Pourri", type: "summit", elevation: 3779, geom: [763671.1877527467, 5705035.608908285] },
      { id: 104151, title: "Refuge du Mont Pourri", type: "hut", elevation: 2373, geom: [759969.7033643792, 5705007.006833921] },
      { id: 104593, title: "Les Arcs", type: "access", elevation: 2120, geom: [760700.8497799084, 5711944.5788480425] },
      { id: 104602, title: "Les Lanches", type: "access", elevation: 1530, geom: [755919.3436918656, 5704422.432265752] }] },
};
const R = 6378137;
export function toLatLng([x, y]) {
  return [(2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180 / Math.PI, (x / R) * 180 / Math.PI];
}
