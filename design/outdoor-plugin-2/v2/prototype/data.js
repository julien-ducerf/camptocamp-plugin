// Données RÉELLES Camptocamp (aucune valeur inventée) :
// - champs de liste : capture de la documentation upstream (05/10/2026), réponse de search_routes ;
// - géométries (EPSG:3857) et points de passage associés : API v6 consultée le 04/12/2026 ;
// - fiche 54085 (résumé, altitude min., orientation) : capture upstream.
// Un champ absent reste absent : l'interface affiche « — » ou « Non renseigné ».
window.C2C = {
  search: { location: "Vanoise", activity: "skitouring", total: 54, fetchedAt: "14:12" },
  routes: [
    { id: 1944775, prefix: "Croix des Verdons / Dent de Burgin", title: "Couloir Ouest", activities: ["skitouring"],
      elevation_max: 2650, height_diff_up: 1240, ratings: [["Toponeige", "4.1"], ["Expo.", "E1"], ["Labande", "PD"]],
      geom: [735378.78257, 5682989.905806], has_geom_detail: false, image: { type: "collaborative", licence: "CC-BY-SA-3.0" },
      waypoints: [{ title: "Croix des Verdons / Dent de Burgin", type: "summit", elevation: 2739, geom: [735378.7825701821, 5682989.905806118] }] },
    { id: 1618656, prefix: "Roc de Burel", title: "Couloir S", activities: ["skitouring"],
      elevation_max: 3075, height_diff_up: 1425, ratings: [["Toponeige", "4.1"], ["Labande", "S4"]],
      geom: [769755.09288, 5671547.746286], has_geom_detail: false, image: null,
      waypoints: [
        { title: "Roc de Burel", type: "summit", elevation: 3075, geom: [770017.993839, 5671985.337388] },
        { title: "Refuge de Vallonbrun", type: "hut", elevation: 2272, geom: [772247.0186844775, 5670491.733368234] },
        { title: "Lanslevillard - Le Mas", type: "access", elevation: 1650, geom: [771605.0391810723, 5668320.589301188] }] },
    { id: 1525817, prefix: "", title: "Pointe de Claret et Aiguille de Méan Martin depuis la Femma", activities: ["skitouring"],
      elevation_max: 3355, height_diff_up: 1500, ratings: [["Toponeige", "3.1"], ["Expo.", "E1"], ["Labande", "S3 · AD-"]],
      geom: [776020.638103, 5675521.505958], has_geom_detail: false, image: null,
      waypoints: [
        { title: "Pointe de Claret", type: "summit", elevation: 3355, geom: [776020.6381028782, 5675521.505958128] },
        { title: "Aiguille de Méan Martin", type: "summit", elevation: 3278, geom: [776820.8026027003, 5677936.45704613] },
        { title: "Refuge de la Femma", type: "hut", elevation: 2352, geom: [771352.380833, 5678810.119145] },
        { title: "Termignon", type: "access", elevation: 1300, geom: [758913.5040357314, 5665198.215620366] }] },
    { id: 54085, prefix: "Mont Pourri", title: "Versant W par le Glacier du Geay", activities: ["skitouring"],
      elevation_max: 3779, height_diff_up: 1425, ratings: [["Toponeige", "4.1"], ["Expo.", "E2"], ["Labande", "S4 · AD"]],
      geom: [760097.1270748401, 5707134.206674027], has_geom_detail: true, image: null,
      detail: { elevation_min: 2370, orientations: ["NW"],
        summary: "Le Mont Pourri est le second sommet de la Vanoise et comporte un système glaciaire important. C'est une montagne cristalline (micaschiste grenu) massive offrant de nombreuses voies. La voie du glacier du Geay est la plus classique. À faire plutôt en début de saison, le glacier étant souvent très crevassé." },
      waypoints: [
        { title: "Mont Pourri", type: "summit", elevation: 3779, geom: [763671.1877527467, 5705035.608908285] },
        { title: "Refuge du Mont Pourri", type: "hut", elevation: 2373, geom: [759969.7033643792, 5705007.006833921] },
        { title: "Les Arcs", type: "access", elevation: 2120, geom: [760700.8497799084, 5711944.5788480425] },
        { title: "Les Lanches", type: "access", elevation: 1530, geom: [755919.3436918656, 5704422.432265752] }] },
  ],
};
