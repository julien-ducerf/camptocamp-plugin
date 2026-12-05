# Direction artistique et design system « Cime » (v2)

> Inspiration : le langage visuel de TrailPeak (outdoor premium, vert forêt et lime, grandes surfaces claires, typographie noire affirmée, cartes arrondies, boutons lime). **Aucun élément n'est repris à l'identique** : pas de logo, de photo, de mise en page ni de texte TrailPeak. Remplace `05-design-system.md` (« Topo »), conservé pour l'historique.

## 1. Contraintes des hôtes qui encadrent l'identité

Règles d'interface OpenAI lues le 04/12/2026 (developers.openai.com/plugins/concepts/ui-guidelines ; lecture partielle, citations approximatives) :

| Règle | Effet sur « Cime » |
|---|---|
| Pas de police personnalisée, même en plein écran ; police système | **aucune police embarquée** : pile système (SF Pro, Segoe UI, Roboto, Inter). L'affirmation passe par les graisses (750–800) et la taille, pas par une fonte |
| Couleurs de marque en accent et sur les boutons principaux, pas sur les fonds ni le texte | lime réservé aux **boutons principaux, à la sélection et aux repères actifs** ; fonds et textes système |
| Carrousel inline : 3 à 8 éléments, chacun avec une image ou un visuel ; une action par élément ; au plus deux actions par carte | cartes compactes avec **visuel obligatoire** (photo ou visuel de marque), un seul geste par carte (ouvrir), une action globale (« Voir sur la carte ») |
| Pas de logo dans la réponse | aucun logo dans la vue : l'hôte affiche le nom de l'app |
| Plein écran pour les tâches riches, « comme les cartes » ; composeur toujours présent | Explorer cartographique en plein écran, zone basse dégagée pour le composeur |
| Contraste WCAG AA | vérifié ci-dessous |

Ces règles conditionnent surtout une publication dans le répertoire ChatGPT. En usage privé, l'identité peut aller plus loin ; « Cime » reste volontairement compatible pour ne pas avoir deux designs (arbitrage D-A1).

## 2. Palette

| Jeton | Clair | Sombre | Usage |
|---|---|---|---|
| `--forest` | `#1D3D30` | `#1D3D30` | visuels de marque, repères, sélection, boutons secondaires forts |
| `--lime` | `#C5F23C` | `#C5F23C` | bouton principal, repère actif, case cochée (sombre), anneau de focus (sombre) |
| `--ink` | `#111B19` | — | texte sur lime, barre de sélection |
| `--snow` / `--canvas` | `#F5F6F2` | `#0C1210` | fond des vues plein écran |
| `--surface` | `#FFFFFF` | `#141D1A` | cartes, panneaux, fiche |
| `--muted` | `#4F5D55` | `#A7B3AA` | texte secondaire |
| `--sage` | `#8B9A8C` | — | filets et décor uniquement |
| `--verify-*` | `#7A4A00` / `#FFF4E0` | `#F4C77A` / `#33260F` | encadré « conditions non fournies » |

Contrastes calculés : encre sur lime **13,5:1** ; blanc sur forêt **11,9:1** ; lime sur forêt 9,2:1 ; texte secondaire sur blanc 6,9:1 ; texte sombre 16,7:1 ; secondaire sombre 7,9:1 ; encadré de vérification 6,9:1 (clair) et 9,3:1 (sombre). **Interdits** : lime comme couleur de texte sur fond clair (1,3:1) ; sauge pour du texte (3,0:1).

Couleurs d'activité : abandonnées comme couleurs. L'activité est portée par une **icône** fine. Aucune couleur ne code la difficulté ni la sécurité ; les cotations sont des étiquettes neutres.

## 3. Typographie (police système)

| Rôle | Taille / graisse | Exemple |
|---|---|---|
| Titre d'écran | 28 / 800, interlettrage −0,02 em | « Comparer 2 itinéraires » |
| Titre de fiche | 24 / 800 | « Versant W par le Glacier du Geay » |
| Chiffre héros | 26–40 / 800, chiffres tabulaires | « 3 779 m » |
| Titre de carte | 16 / 750, 2 lignes max | « Couloir Ouest » |
| Surtitre | 11,5 / 650, capitales, +0,04 em | « MONT POURRI » |
| Corps | 15 / 400 ; secondaire 13 | — |

## 4. Formes, espacements, élévation

Rayons 24 (cartes, panneaux, feuille), 18 (visuels), 12 (encadrés), pilule pour boutons et puces. Espacements 4/8/12/16/20/24. Ombre unique douce (deux couches). Boutons ronds 40 px (zoom, recentrer, fond, flèche de recherche) ; cibles ≥ 40 px, ≥ 44 px sur mobile.

## 5. Visuels

1. **Photo Camptocamp sous licence** (V1.1, voir D-C2) : cadre 16:10, crédit auteur + licence sur l'image, texte alternatif.
2. **Visuel de marque** (V1, et repli permanent) : aplat forêt, **motif de lignes identique pour tous les itinéraires** (signature graphique, jamais un relief ou un lieu), icône d'activité, **altitude max réelle** en chiffre héros. Il donne du rythme sans rien inventer ; il ne prétend pas représenter la montagne.
3. **Carte** : repères forêt avec l'altitude, repère actif lime, points de passage (sommet, refuge, accès) en pastilles fines. Échelle calculée, attribution du fond toujours visible.

Icônes : traits 1,6 px, arrondis, monochromes (ski, sommet, refuge, accès, boussole, dénivelé, calques, IA…).

## 6. Mode sombre

Vrai thème, pas une inversion : surfaces vert très sombre, lime promu en couleur d'état (sélection, filtre actif, case cochée), visuels forêt inchangés, encadré de vérification ambré. Suit `prefers-color-scheme` et le thème transmis par l'hôte (`ui/notifications/host-context-changed`).

## 7. Composants

Carte compacte · élément de liste · repère · point de passage · fiche flottante (Desktop) · feuille repliable (mobile : aperçu → fiche) · panneau de fiche · barre de sélection · puces de filtres · encadré de vérification · citation communautaire · tableau de comparaison avec barres · mini-carte de comparaison · brief de sortie · états (chargement, erreur, vide, lieu approximatif, sans position, sans photo).

Les maquettes et le prototype `v2/prototype/` font foi pour les mesures.
