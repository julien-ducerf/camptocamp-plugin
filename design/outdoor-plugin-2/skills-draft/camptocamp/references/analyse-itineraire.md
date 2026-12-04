# Analyse technique d'un itinéraire

1. `get_route` sur l'identifiant. Ne déduis pas les détails d'une ligne de résultat de recherche.
2. Présente : activités, chaque cotation **avec son système** (globale, libre, obligatoire, engagement, équipement, ski…), altitudes, dénivelés, orientation, durée **si fournies**.
3. Cite les textes contributeurs (description, remarques, matériel) comme tels ; résume sans ajouter d'information.
4. Matériel : uniquement ce qui figure dans la section matériel ou la description. Sinon : « matériel non précisé sur la fiche ».
5. Points de passage : `get_waypoint` pour le sommet principal ou un refuge si l'utilisateur en a besoin.
6. Sorties associées : ce sont des **témoignages datés** ; donne la date, l'ancienneté et la note de conditions attribuée à son auteur.
7. Termine par les inconnues importantes pour l'activité (voir `preparation.md`).
