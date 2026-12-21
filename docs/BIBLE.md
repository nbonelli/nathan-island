# Bible 3D — vocabulaire et leviers

À lire en une fois au début d’une session. Les prompts flous se traduisent avec ces termes, pas avec des adjectifs.

## Objectif

Une île-village miniature, chaude et lisible, où l’on marche jusqu’à un PNJ, inspecte des monuments projets, pêche / filet, et lit des cartes crème. Référence : *Animal Crossing: New Horizons* (daylight, formes rondes, horizon courbé). Chara design **original** (pas d’espèces Nintendo).

## Boucle cœur

Marcher (WASD / flèches / clic-sol) → s’approcher d’un villageois ou d’un monument → invite → dialogue / inspection. Outils `1/2/3` pour mains / filet / canne. Le tiroir **Quick Portfolio** et l’**Encyclopédie** donnent le même contenu sans 3D obligatoire.

## Leviers (termes exacts)

| Terme | Ce que ça change | Levier projet |
|---|---|---|
| **Frustum culling** | Three.js saute les meshes hors du frustum caméra (`object.frustumCulled`). | Laisser `frustumCulled = true`. Ne pas fusionner toute l’île en un mesh unique. |
| **Occlusion culling** | Ne pas dessiner ce qui est caché derrière un occluder. | Distance culling ; maisons peuvent servir d’occluders plus tard. |
| **Instancing** | Un draw call pour N copies (`InstancedMesh`). | Arbres multi-cluster, fleurs, buissons, fruits, herbe. |
| **LOD** | Mesh plus simple au loin. | Distance culling aujourd’hui. |
| **Distance culling** | Masquer un prop au-delà d’un rayon autour du joueur. | `CULL_DISTANCE` dans `src/scene/constants.ts`. |
| **Rolling-world curvature** | Les sommets descendent avec le carré de la distance XZ caméra. | `uCurvature` + `uCurvatureEnabled` via `onBeforeCompile` + clé programme unique. Touche **C**. |
| **Toon rim (flat-safe)** | Soft Fresnel edge light. | Injecter après `emissivemap_fragment` avec le `normal` fragment (pas `vNormal` — absent en `FLAT_SHADED`). |
| **Merge static attrs** | Fusion de géométries hétérogènes. | Normaliser index / `position`+`normal`+`uv` avant `mergeGeometries`. |
| **Wind sway** | Balancement vertex du feuillage (avec rolling-world). | `uTime` + `uWind` dans `rollingWorld.ts`. |
| **Sky dome gradient** | Horizon chaud / zénith bleu + nuages stylisés. | `src/scene/sky.ts`. |
| **Water depth ramp** | 3 tons eau + ripple + écume de rivage. | `src/scene/water.ts` (océan + étang). |
| **Hemisphere light** | Ciel chaud + rebond sol, fill sans ombre. | `HemisphereLight` chaud / sol vert. |
| **Directional light** | Soleil, seule lumière qui caste. | Ombres `PCFSoftShadowMap`, frustum serré sur le joueur. |
| **ACES Filmic tone mapping** | Compresse les hautes lumières. | Exposition ~1.08. Bloom **off**. |
| **Contact shadow** | Tache douce sous un personnage, suit `(x,z)` + lift. | Géométrie disque en XZ ; instances en monde, pas de `mesh.rotation` orpheline. |
| **Merged static meshes** | Plusieurs props → un mesh par matériau. | `mergeMeshesByMaterial` dans `src/scene/mergeStaticMeshes.ts`. |
| **Home-radius patrol** | PNJ restent autour de leur maison. | `HOME_PADS` + `npcBehaviors.ts`. |
| **Sanctuary monuments** | Stèles projets interactives. | `src/scene/monuments.ts` + `src/data/monuments.ts`. |
| **Tool slot** | Mains / filet / canne visibles en 3D. | Touches `1/2/3` + toolbar HUD. |
| **Raycast click-to-move** | Intersection rayon caméra / sol → cible de marche. | `Raycaster` sur le mesh île. |
| **Draw call** | Un `render` GPU par objet/matériau. Budget **≤ 60**. | `renderer.info.render.calls` ; fusionner le statique, instancer le répété. |
| **Follow camera** | Caméra amortie derrière / au-dessus du joueur. | Offset fixe, lerp ; snap si `prefers-reduced-motion`. |

## Références

- Direction artistique : daylight Animal Crossing, UI crème, pas de démo Three.js sombre.
- Skill : `.cursor/skills/do-the-git-thing/SKILL.md`.
- Données publiques : `src/data/npcs.ts`, `src/data/monuments.ts`, `src/data/critters.ts`.
- Layout : `src/scene/layout.ts` (place, étang, sanctuaire, maisons).

## Carte des features opérables

| Action joueur | Résultat |
|---|---|
| WASD / flèches | Le villageois joueur marche sur l’île. |
| Clic / tap sur le sol | Marche vers le point. |
| Approche PNJ | Invite « Parler » ; bulle `!` / salut. |
| `E` / Espace / clic PNJ | Dialogue crème à choix multiples (Q&A recruteurs / clients). |
| Caméra proche + zoom | Follow cam intime ; zoom fluide en dialogue / capture. |
| Courbure forte | `CURVATURE` ~0.0054 sur tous les matériaux rolling-world. |
| Pêche en mer | Canne `3` près d’une ombre océan / ponton → touches → ferrer. |
| Approche monument | Invite inspection + lien projet. |
| `1` / `2` / `3` | Mains libres / filet / canne (outil 3D). |
| Filet près d’un insecte + `E` | Capture + encart pun + anecdote Nathan. |
| Canne près d’une ombre + `E` | Touches → ferrer `!` → capture. |
| `E` mains libres près d’un arbre fruitier | Secouer → fruit au sol. |
| `E` près d’un banc | S’asseoir / se lever. |
| `R` / bouton Émotes | Roue Saluer / Joie / Applaudir / Réfléchir. |
| Encyclopédie | Carnet `X/N` captures + anecdotes (incl. easter eggs). |
| Quick Portfolio | Tiroir HTML avec le roster public (EPITA · Theodo · CCAR-F). |
| Easter inspect | `E` près du drapeau Helldivers (« Douce Liberté ») ou de la Hache Léviathan. |
| `C` | Active / coupe la courbure d’horizon. |

## Budgets

- Draw calls **cible ≤ 60** via instancing + merge static (`renderer.info`). Phase 2 craft (maisons thématiques, monuments, personnages) peut dépasser tant qu’un passage atlas/matériaux partagés n’est pas passé — surveiller avant polish.
- Desktop 60 FPS, mobile 30+ FPS (SwiftShader cloud ≠ GPU desktop).
- HUD lisible à 360px ; badge FPS masqué ≤480px.
- Fallback non-3D toujours disponible.

## Interdits

- Néon, violet, dark-mode, bloom fort.
- Un mesh par fleur / arbre / piquet.
- Mentions hors roster public (voir `AGENTS.md`).
- Espèces / personnages déposés Nintendo.
- Trailers `Co-authored-by` dans les commits.
