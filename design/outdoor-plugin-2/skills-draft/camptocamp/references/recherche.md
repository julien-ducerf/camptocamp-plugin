# Recherche et sélection d'itinéraires

1. Reformule la demande en critères vérifiables : lieu, activité(s), cotation, altitude, dénivelé, orientation, nombre de résultats.
2. Lieu, massif, village → `location`. Titre d'itinéraire → `query`. Ne mélange pas.
3. Activité → `activities` (alias FR/EN acceptés par le MCP : ne les traduis pas toi-même).
4. Cotation alpine (`F`…`ABO+`) → `global_rating_min/max`. Cotation d'escalade libre (`5c`, `6a+`) → `rock_free_rating_min/max`. Ne convertis jamais l'une en l'autre.
5. Cotations ski (Toponeige, Labande), randonnée (T1–T5), glace, mixte : **non filtrables** avec le contrat actuel. Dis-le, recherche plus large, puis lis les cotations dans les résultats.
6. Commence par 10 résultats ; pagine avec `offset` seulement si l'utilisateur le demande.
7. Restitue un tableau compact (nom lié, activité, cotation(s), altitude max, dénivelé) ; « — » pour une absence, avec une légende.
8. Sommet, refuge, abri : `search_waypoints` puis `get_waypoint` pour l'altitude et les coordonnées.
