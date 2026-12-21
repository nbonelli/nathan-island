# Bible 3D — vocabulaire et leviers

À lire en une fois au début d’une session. Les prompts flous se traduisent avec ces termes, pas avec des adjectifs.

## Objectif

Une île-village miniature, chaude et lisible, où l’on marche jusqu’à un PNJ et où l’on lit une carte crème. Référence : *Animal Crossing: New Horizons* (daylight, formes rondes, horizon courbé).

## Boucle cœur

Marcher (WASD / flèches / clic-sol) → s’approcher d’un villageois → invite → dialogue → carte projet. Le tiroir **Quick Portfolio** donne le même contenu sans WebGL.

## Leviers (termes exacts)

| Terme | Ce que ça change | Levier projet |
|---|---|---|
| **Frustum culling** | Three.js saute les meshes hors du frustum caméra (`object.frustumCulled`). | Laisser `frustumCulled = true`. Ne pas fusionner toute l’île en un mesh unique. |
| **Occlusion culling** | Ne pas dessiner ce qui est caché derrière un occluder. | Phase 0 : pas d’occlusion query. Les maisons futures pourront servir d’occluders ; jusque-là, distance culling. |
| **Instancing** | Un draw call pour N copies (`InstancedMesh`). | Arbres, fleurs, clôtures, herbe. Interdit : un `Mesh` par brin d’herbe. |
| **LOD** | Mesh plus simple au loin. | Phase 0 : culling distance. Phase 2 : 2 niveaux (proche / billboard ou mesh réduit). |
| **Distance culling** | Masquer un prop au-delà d’un rayon autour du joueur. | `CULL_DISTANCE` dans `src/scene/constants.ts`. |
| **Rolling-world curvature** | Les sommets descendent avec le carré de la distance XZ caméra, horizon miniature. | `uCurvature` + `uCurvatureEnabled` via `onBeforeCompile`. Touche **C** pour comparer. |
| **Hemisphere light** | Ciel chaud + rebond sol, fill sans ombre. | `HemisphereLight` ciel `#ffe6b8` / sol `#7ea35a`. |
| **Directional light** | Soleil, seule lumière qui caste. | Couleur `#fff1d0`, ombres `PCFSoftShadowMap`. |
| **ACES Filmic tone mapping** | Compresse les hautes lumières, évite le blanc brûlé. | `renderer.toneMapping = ACESFilmicToneMapping`, exposition ~1.05. |
| **Bloom** | Halo sur les sources vives. | **Off** en Phase 0. Si un jour activé : seuil haut, force très basse. Pas de néon. |
| **Color grading** | Teinte finale (contraste, warmth). | D’abord lumières + ACES. Pas de LUT dark-mode. |
| **Shadow frustum** | Volume d’ombre de la lumière directionnelle. | `left/right/top/bottom` serrés (~±28) et `shadow.camera` recentré sur le joueur. |
| **Contact shadow** | Tache douce sous un personnage, ancre au sol. | Disque transparent sous joueur / PNJ. |
| **Raycast click-to-move** | Intersection rayon caméra / sol → cible de marche. | `Raycaster` sur le mesh île + plage. |
| **Collision grid** | Empêche eau, PNJ, props. | Cercle île + rayons autour des villageois. Phase 1 : grille. |
| **Draw call** | Un `render` GPU par objet/matériau. Budget **≤ 60**. | Lire `renderer.info.render.calls`. |
| **Follow camera** | Caméra amortie derrière / au-dessus du joueur. | Offset fixe, lerp ; snap si `prefers-reduced-motion`. |

## Références

- Direction artistique : daylight Animal Crossing, UI crème, pas de démo Three.js sombre.
- Skill : `.cursor/skills/do-the-git-thing/SKILL.md`.
- Données publiques : `src/data/npcs.ts`.

## Carte des features opérables

| Action joueur | Résultat |
|---|---|
| WASD / flèches | Le villageois joueur marche sur l’île. |
| Clic / tap sur le sol | Marche vers le point. |
| Approche PNJ | Invite « Parler ». |
| `E` / Espace / clic PNJ | Carte de dialogue crème. |
| Quick Portfolio | Tiroir HTML avec le roster public. |
| `C` | Active / coupe la courbure d’horizon. |

## Budgets

- Draw calls ≤ 60.
- Desktop 60 FPS, mobile 30+ FPS.
- HUD lisible à 360px.
- Fallback non-3D toujours disponible.

## Interdits

- Néon, violet, dark-mode, bloom fort.
- Un mesh par fleur / arbre / piquet.
- Mentions hors roster public (voir `AGENTS.md`).
