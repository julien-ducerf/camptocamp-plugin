# 03 — Architecture cible

> **Mise à jour du 04/12/2026** (arbitrages de Julien, [09](09-decisions.md)) : pont MCP Apps = SDK `ext-apps` 1.7.5 embarqué au build (spike concluant) ; cache serveur avec coalescence et mémo de la vue pour ne pas dupliquer les appels ([11](11-anti-doublons-api.md)) ; contenus contributeurs traités en cinq couches ([10](10-securite-contenus-contributeurs.md)) ; transport HTTP natif en étude seulement (D4) ; convergence upstream par lots ([12](12-convergence-upstream.md)).

> Proposition à valider. Rien n'est implémenté. Les choix ouverts sont numérotés D1… et repris dans [09-decisions.md](09-decisions.md).

## 1. Principe directeur

**Un seul moteur, plusieurs vitrines.** Toute la logique Camptocamp (appel API, résolution de lieu, normalisation, validation, mise en forme) reste dans les handlers du serveur MCP. Le texte, la sortie structurée et l'interface ne sont que trois **projections** du même résultat.

```
                        ┌──────────────────────────────────────────────┐
  api.camptocamp.org ◄──┤  Serveur MCP camptocamp (fork, TypeScript)   │
  (source externe,      │                                              │
   lecture seule)       │  api/        client HTTP typé (existant)     │
                        │  converters/ alias, cotations (existant)     │
                        │  tools/      6 handlers (existant)  ───────┐ │
                        │  structured/ mapping API → données ◄───────┘ │
                        │      │                                       │
                        │      ├─► content[text]  (contrat actuel,     │
                        │      │                   octet pour octet)   │
                        │      └─► structuredContent + outputSchema    │
                        │                                              │
                        │  ui/         ressource ui://camptocamp/      │
                        │              explorer (HTML autonome)        │
                        │              + outil de rendu show_routes    │
                        │  ui/openai   métadonnées openai/* (option)   │
                        │                                              │
                        │  transports/ stdio (existant) · HTTP (option)│
                        └──────────────────────────────────────────────┘
                                │                        │
                 stdio local    │                        │  HTTPS Streamable HTTP
       ┌────────────────────────┘                        └────────────────────────┐
       ▼                                                                          ▼
 Package Agent Plugins (dépôt camptocamp-plugin)                 Instance auto-hébergée
 plugin.json · mcp.json · skills/ · bundle serveur              (Docker, par chaque utilisateur;
 → ChatGPT/Codex Desktop, Claude Code, Cowork local             VPS de Julien = une instance parmi d'autres)
                                                                → ChatGPT Web/Work, claude.ai, mobile
```

## 2. Composants et responsabilités

| Composant | Responsabilité | Ne fait pas | Dépôt |
|---|---|---|---|
| **Client API** (`src/api`) | Appels HTTP à `api.camptocamp.org`, typage des réponses | Mise en forme, décisions | `mcp-camptocamp` |
| **Handlers d'outils** (`src/tools`) | Valider l'entrée, normaliser, résoudre le lieu, appeler l'API | Rendu HTML | `mcp-camptocamp` |
| **Projection structurée** (`src/structured`, nouveau) | Transformer la réponse API en objets stables (`RouteSummary`, `RouteDetail`…) avec URL canonique ; **omettre** tout champ absent | Inventer une valeur par défaut, calculer une difficulté | `mcp-camptocamp` |
| **Projection texte** (existant) | Produire exactement la même sortie texte qu'aujourd'hui (+ ajouts compatibles décidés en D3) | — | `mcp-camptocamp` |
| **Vue MCP App** (`ui/`, nouveau) | Afficher, filtrer côté présentation, sélectionner, déclencher des appels d'outils via l'hôte | Appeler l'API Camptocamp, trier selon une « qualité », interpréter des conditions | `mcp-camptocamp` (servie par le serveur) |
| **Adaptateur OpenAI** (`src/ui/openai.ts`, nouveau) | Ajouter les clés `openai/*` aux métadonnées | Toute logique | `mcp-camptocamp` |
| **Transport HTTP** (option, D4) | Exposer le même serveur en Streamable HTTP sans état | Authentifier des humains | `mcp-camptocamp` |
| **Skill(s)** | Méthode : quand appeler quel outil, comment restituer, précautions | Reformater les données, deviner des valeurs | `camptocamp-plugin` |
| **Package** | Manifeste, déclaration MCP, skills, bundle, docs d'installation par surface | Héberger un service | `camptocamp-plugin` |

## 3. Réutiliser les outils depuis l'interface sans dupliquer la logique

**Recommandation : la vue n'a aucun accès réseau** (`connectDomains: []`) et passe exclusivement par `tools/call` relayé par l'hôte vers les **six outils existants**. C'est le mécanisme standard MCP Apps, il fonctionne à l'identique dans ChatGPT, Claude et VS Code.

| Option | Description | Verdict |
|---|---|---|
| A. Vue → `tools/call` → handlers existants | La vue lit `structuredContent` des mêmes outils que le modèle | ✅ **Retenue** : zéro duplication, une seule surface de test, CSP fermée |
| B. Vue → API Camptocamp en direct (`fetch`) | Logique de recherche réécrite en JS | ❌ Duplication, CSP ouverte, divergence garantie |
| C. Outils « app-only » dédiés (`visibility: ["app"]`) | Variantes des outils pour l'UI | ⚠️ Seulement si un besoin de pagination ou de lot n'est pas couvert ; à éviter en V1 |
| D. Backend intermédiaire | Service tiers entre UI et MCP | ❌ Contraire au principe « pas de service superflu » |

### 3.1 Sortie structurée : ajout compatible

Le MCP ajoute à chacun des six outils un `outputSchema` et un `structuredContent`, **sans toucher au bloc texte**. Les clients qui ignorent `structuredContent` voient exactement le même résultat qu'aujourd'hui. Les tests existants plus des tests « golden » sur le texte garantissent la non-régression.

> Point d'attention [Fait, spec MCP] : quand un outil déclare un `outputSchema`, le `structuredContent` doit le respecter. Un schéma trop strict peut faire échouer un appel. Les schémas seront donc permissifs (champs optionnels, `passthrough`).

Contrat proposé (TypeScript simplifié) :

```ts
interface Provenance {
  source: "camptocamp.org";
  fetched_at: string;        // ISO 8601, horodatage de l'appel API
  lang: "fr";                // langue demandée
  license_hint: string;      // ex. "Contenus Camptocamp : voir la licence de chaque document"
}

interface RouteSummary {
  id: number;
  url: string;               // https://www.camptocamp.org/routes/<id>
  title: string;
  title_prefix?: string;     // nom du sommet quand fourni
  activities: string[];      // identifiants Camptocamp
  elevation_max?: number;
  height_diff_up?: number;           // [Hypothèse] fourni par l'API en liste
  height_diff_difficulties?: number;
  orientations?: string[];           // [Hypothèse] idem
  ratings: Partial<Record<RatingSystem, string>>; // seulement les cotations présentes
}

interface SearchRoutesResult {
  provenance: Provenance;
  query: {
    filters: Record<string, unknown>;          // filtres effectivement envoyés
    resolved_location?: { waypoint_id: number; title: string; match: "exact_fr" | "exact_other" | "first_result" };
  };
  total: number; offset: number; limit: number;
  items: RouteSummary[];
}

interface RouteDetail extends RouteSummary {
  elevation_min?: number;
  height_diff_down?: number;
  durations?: string[];
  texts: {                    // texte contributeur, jamais interprété
    description?: string; remarks?: string; gear?: string; route_history?: string;
  };
  waypoints?: Array<{ id: number; url: string; title: string; type: string; elevation?: number; main?: boolean }>;
  recent_outings?: Array<{ id: number; url: string; title: string; date_start?: string; date_end?: string; condition_rating?: string }>;
  geometry?: { kind: "point" | "line"; coordinates_wgs84: number[] | number[][] };
}
```

`match: "first_result"` corrige le risque M6 : la vue affiche « Zone interprétée : *X* (correspondance approximative) » et le skill demande confirmation.

### 3.2 Outil de rendu

Conformément à la doc ChatGPT (« seul l'outil de rendu porte `resourceUri` ») et pour ne **pas** modifier les six contrats :

| Outil | Rôle | Entrées | `_meta.ui.resourceUri` |
|---|---|---|---|
| `show_routes` *(nouveau, lecture seule)* | Ouvrir CampToCamp Explorer sur une recherche ou une sélection | **exactement** le schéma de `search_routes` + `route_ids?[] (≤ 10)` + `view?: "results" \| "route" \| "compare"` ; `{}` accepté (point d'entrée global) | `ui://camptocamp/explorer` |
| 6 outils existants | Données | inchangées | aucune |

`show_routes` réutilise `handleSearchRoutes` / `handleGetRoute` : il ne contient **aucune** logique propre. Son texte de repli résume les résultats pour les hôtes sans UI.

### 3.3 Interactions vue ↔ hôte (standard MCP Apps)

| Besoin | Message | Standard / OpenAI |
|---|---|---|
| Recevoir les résultats initiaux | `ui/notifications/tool-result` | Standard |
| Charger une fiche, paginer, relancer avec filtres | `tools/call` → `get_route`, `search_routes` | Standard |
| Ouvrir la fiche Camptocamp | `ui/open-link` | Standard |
| Transmettre la sélection à l'assistant | `ui/update-model-context` (texte + liens + `structuredContent`) | Standard ; **groupe** « Itinéraires sélectionnés » via `_meta["openai/group"]` (OpenAI) |
| « Comparer » / « Préparer la sortie » | `ui/message` (rôle `user`) | Standard ; **brouillon non envoyé** via `_meta["openai/message"] = {send:false}` (OpenAI) |
| Plein écran | `ui/request-display-mode` | Standard ; préférence pré-déclarée via `_meta["openai/ui"]` (OpenAI) |
| Thème | variables CSS de l'hôte (`styles.variables`) | Standard |
| Ouvrir l'Explorer sans prompt | point d'entrée global `_meta["openai/ui"].entrypoints` | **OpenAI uniquement** |

## 4. Isolation des extensions ChatGPT

- Un module unique `src/ui/openai.ts` exporte des fonctions pures qui **ajoutent** des clés `openai/*` à des objets `_meta`. Supprimer ce fichier ne casse rien.
- Côté vue, chaque comportement OpenAI est conditionné par `hostCapabilities.experimental["openai/modelContext" | "openai/message"]`. Jamais de test sur le nom de l'hôte.
- **Pas de dépendance à `@openai/mcp-extensions`** : il exige le SDK MCP 2.x et zod 4 ; nos besoins tiennent en une dizaine de clés documentées. À réévaluer si les formulaires étendus ou les réglages deviennent utiles.

## 5. Choix techniques de la vue

| Sujet | Proposition | Justification |
|---|---|---|
| Framework | **Aucun** : TypeScript + DOM + CSS | Une vue de lecture ; React apporterait 40 Ko+ et une chaîne de build sans bénéfice réel |
| Pont MCP Apps | D5 : SDK `ext-apps` embarqué **au build** (devDependency, rien en production serveur) **ou** pont maison ~150 lignes | Le SDK suit la spec ; le pont maison évite SDK 2.x / zod 4. Recommandation : spike des deux, garder le plus léger qui passe les tests |
| Livraison | Un fichier HTML autonome (CSS/JS inline) généré par `esbuild` (devDependency) et servi par `resources/read` | Exigence de CSP, aucune ressource externe |
| Carte / photos | **Hors V1** (D6) | Droits et CSP à valider ; repli : lien vers la fiche Camptocamp |
| Accessibilité | WCAG 2.1 AA : contrastes, clavier, `aria-live` pour les chargements, cibles ≥ 44 px sur mobile | — |
| i18n | FR en V1, libellés externalisés | Le MCP est FR-only aujourd'hui |

## 6. Transport et distribution

| Mode | Usage | Auth | Statut proposé |
|---|---|---|---|
| **stdio** | Plugin local (ChatGPT/Codex Desktop, Claude Desktop config, Claude Code, Cowork local, Cursor…) | aucune | existant, conservé |
| **HTTP Streamable, sans état** | ChatGPT Web/Work, claude.ai, mobile | `none` (profil public read-only) ou jeton bearer (instances privées) ; OAuth hors périmètre | D4 : porter le module HTTP de l'upstream (MIT) **ou** garder `mcp-proxy` |
| **Image Docker** | Auto-hébergement par des tiers | idem | à publier sous l'identité du fork (D7) |

Aucune URL de VPS dans le package. Le VPS de Julien reste une **instance personnelle**, configurée hors dépôt, conformément au registre MCP Platform (profil public read-only, Caddy → backend local).

## 7. Organisation des dépôts

| Option | Pour | Contre |
|---|---|---|
| **O1. Statu quo** (copie manuelle du build) | rien à changer | dérive de versions, 25 Mo de `node_modules` versionnés |
| **O2. Deux dépôts aux rôles nets + synchronisation outillée** *(recommandé)* | `mcp-camptocamp` = moteur + UI + Docker (lignée fork conservée, synchronisable avec l'upstream) ; `camptocamp-plugin` = distribution (manifestes, skills, bundle signé par empreinte, docs par surface) | deux versions à suivre (mitigé par un script `sync-mcp <tag>` et une table de compatibilité) |
| O3. Monodépôt (plugin dans le dépôt MCP) | une seule version | mélange la lignée du fork avec la distribution, complique la synchronisation upstream et la contribution |
| O4. Dépendre du paquet npm upstream | maintenance minimale | perte de `location` et des contrats du fork, pas de sortie structurée upstream |

Pourquoi la vue va dans le dépôt MCP : une ressource MCP Apps est **servie par le serveur MCP**. La mettre dans le dépôt plugin créerait un couplage inverse.

## 8. Ce qui reste strictement identique

- Les **noms, descriptions d'entrée et sorties texte** des six outils.
- Le fonctionnement **lecture seule** : aucune écriture vers Camptocamp, aucun compte, aucun secret utilisateur.
- La donnée reste **externe** : pas de cache persistant, pas de base locale. Un cache mémoire court (TTL de quelques minutes) peut être envisagé plus tard pour ménager l'API bénévole, sans persistance.
