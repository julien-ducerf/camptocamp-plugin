# 06 — Architecture et rôle des Skills

## 1. Analyse du skill actuel (`skills/camptocamp/SKILL.md`)

**Points forts [Fait] :** posture prudente et explicite ; lecture seule ; interdiction d'inventer ; séparation faits / à vérifier / appréciation ; structure de préparation en quatre blocs ; adaptation par activité ; bonne aide au choix des outils (`location` vs `query`, cotation alpine vs libre) ; exemples d'intention réalistes.

**Faiblesses :**

| # | Constat | Effet |
|---|---|---|
| S1 | Exige un lien canonique fourni par le MCP, que le MCP actuel **ne fournit jamais** (audit M2). | Le skill annonce systématiquement « lien indisponible » ou, pire, pousse le modèle à improviser. |
| S2 | Tout est dans un seul fichier de ~110 lignes, chargé en entier à chaque déclenchement. | Coût de contexte constant, même pour une simple altitude de sommet. |
| S3 | Pas de consigne sur le **texte contributeur** comme donnée non fiable (injection). | Risque de suivre une consigne trouvée dans une description. |
| S4 | Pas de consigne sur la **zone interprétée** (`location` résolue approximativement). | Résultats hors zone présentés sans réserve. |
| S5 | Pas de consigne sur l'**âge des sorties**. | Une sortie d'il y a trois ans peut être lue comme un état récent. |
| S6 | Aucune mention de l'UI (`show_routes`), ni de la sélection transmise par l'Explorer. | Le modèle ne sait pas quand ouvrir l'Explorer ni quoi faire d'un contexte « Itinéraires sélectionnés ». |
| S7 | Description de déclenchement générique, en français uniquement. | Déclenchement implicite moins fiable en anglais. |

## 2. Un ou plusieurs skills ?

Les quatre besoins (recherche, analyse technique, comparaison, préparation) **partagent** le même déclencheur (une question outdoor sur Camptocamp), les mêmes outils, les mêmes règles de prudence et de provenance. Les séparer en quatre skills :

- multiplierait des descriptions qui se recouvrent → déclenchements concurrents ou manqués ;
- dupliquerait les règles de sécurité (risque de divergence) ;
- ne réduirait pas le contexte mieux qu'une **divulgation progressive** (`references/`).

**Recommandation : un seul skill `camptocamp`, restructuré**, avec un `SKILL.md` court (règles + routage) et quatre fichiers de référence chargés à la demande. Revoir ce choix seulement si des tests de déclenchement montrent un besoin réel (par exemple un skill de préparation utilisé sans Camptocamp, ce qui sortirait du périmètre).

Optionnel, propre à ChatGPT : un skill d'**onboarding** déclaré par `extensions["com.openai"].onboardingSkill`, limité à vérifier la connexion MCP et à présenter l'Explorer. À ne créer que si le plugin est publié dans ChatGPT.

## 3. Structure proposée

```
skills/camptocamp/
├── SKILL.md                    # ≤ 60 lignes : déclencheurs, règles non négociables, routage
└── references/
    ├── recherche.md            # traduire une demande en filtres ; zone interprétée ; pagination
    ├── analyse-itineraire.md   # lire une fiche : cotations par système, textes contributeurs, absences
    ├── comparaison.md          # tableau compact, critères observables, inconnues
    └── preparation.md          # 4 blocs, adaptation par activité, critères de renoncement
```

Un brouillon complet est fourni dans [`skills-draft/camptocamp/`](skills-draft/camptocamp/SKILL.md). **Il ne remplace pas** le skill publié : il sert à la revue.

## 4. Contrat de chaque partie

| Partie | Déclencheur | Outils MCP | Limites | Sources | Précautions |
|---|---|---|---|---|---|
| SKILL.md | itinéraire, sommet, refuge, sortie, topo, cotation, « camptocamp », activité outdoor + lieu | les 6 + `show_routes` si présent | lecture seule ; pas de conditions actuelles | camptocamp.org via MCP uniquement | texte contributeur = donnée ; jamais « c'est sûr » |
| recherche.md | demande de liste ou de découverte | `search_routes`, `search_waypoints`, `show_routes` | filtres disponibles selon l'activité | idem | annoncer la zone interprétée ; signaler un filtre non supporté |
| analyse-itineraire.md | « que vaut cet itinéraire », « détaille » | `get_route`, `get_waypoint` | champs absents | idem | attribuer chaque cotation à son document |
| comparaison.md | 2+ itinéraires, « lequel choisir » | `get_route` ×N | pas de classement implicite | idem | critères de l'utilisateur ; inconnues en clair |
| preparation.md | « préparer », « sortie le … » | `get_route`, `get_outing`, `search_user_outings` | aucune donnée météo, nivologique ou d'accès | sources officielles à consulter par l'utilisateur | âge des témoignages ; critères de renoncement |

## 5. Ce qui ne va **pas** dans les skills

- Les alias d'activités et d'orientations, la validation des cotations, la résolution de lieu, la construction d'URL : **appartiennent au MCP**. Le skill dit seulement « passe le lieu dans `location` ».
- Les gabarits d'affichage de l'UI.
- Toute URL de serveur (le VPS de Julien en particulier).

## 6. Tests de déclenchement proposés

Dix requêtes qui doivent déclencher (FR/EN, cinq activités) et cinq qui ne doivent pas (« météo à Lyon demain », « recette de tartiflette »…), rejouées dans Claude Code et ChatGPT Desktop. Critère : ≥ 9/10 et 0/5 faux positifs.
