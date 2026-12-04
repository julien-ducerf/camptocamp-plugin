# Prototype local — CampToCamp Explorer

Fichier unique `index.html`, sans dépendance, sans backend, sans appel réseau. Ouvrir dans un navigateur.

- **Simulateur d'hôte** (barre sombre, hors produit) : mode `inline` / `fullscreen`, largeur 1280 / 768 / 375, thème, hôte ChatGPT (avec clés `openai/*`) ou hôte MCP Apps standard.
- **Journal de droite** : messages MCP Apps que la vue enverrait (`tools/call`, `ui/update-model-context`, `ui/message`, `ui/open-link`, `ui/request-display-mode`).
- **Données** : extraits réels capturés dans la documentation de `olaurendeau/mcp-camptocamp` (05/10/2026) — recherche ski de randonnée en Vanoise (3 lignes) et fiche 54085 (Mont Pourri). Aucun champ n'a été complété ; ce qui manque s'affiche comme absent. Les filtres ne produisent pas de nouveaux résultats : ils montrent l'appel qui serait envoyé.
- Tout texte de données passe par `createTextNode` (jamais `innerHTML`), comme exigé pour le texte contributeur.

Captures d'écran : `screenshots/`.

Ce prototype illustre la conception ; il n'est pas le code de production (voir `../03-architecture-cible.md`).
