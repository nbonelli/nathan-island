# Plan — portfolio île 3D

Roadmap réaliste. Chaque phase laisse une boucle jouable. Ne pas empiler le polish avant que la phase précédente tourne.

## Phase 0 — Boucle cœur bootable

**État : livrée dans ce dépôt.**

- Vite + TypeScript strict + Three.js.
- Île miniature ensoleillée, lumière hémisphère + directionnelle, ombres douces, ACES Filmic.
- Shader d’horizon courbé, activable.
- Arbres low-poly en `InstancedMesh`, chemins, 6 villageois issus de `src/data/npcs.ts`.
- Joueur WASD / flèches + clic / tap au sol, caméra follow.
- Invite de proximité + carte de dialogue crème (`E` / Espace / clic PNJ).
- Bouton **Quick Portfolio** (tiroir HTML, SEO, `prefers-reduced-motion`).

**Preuve :** `npm run build` vert ; on marche, on parle à un PNJ, le tiroir liste le roster public.

## Phase 1 — Terrain du village et courbure

- Relief doux lisible (buttes, plage, place centrale).
- Courbure rolling-world calibrée (constante unique, debug).
- Collision grille simple : eau, falaises, bâtiments.
- Ombres directionnelles dont le frustum suit le joueur.

**Preuve :** l’horizon se courbe sans casser les pieds du joueur ; on ne traverse pas l’eau.

## Phase 2 — Assets cozy et lumière

- Maisons, clôtures, fleurs, herbe — formes rondes, low-poly.
- Golden hour optionnelle (teinte, exposition ACES).
- Contact shadows sous personnages et props.
- Instancing + LOD / distance culling pour tenir ≤ 60 draw calls.

**Preuve :** capture village vs référence Animal Crossing daylight ; `renderer.info.render.calls ≤ 60`.

## Phase 3 — PNJ, dialogue, cartes projet

- Silhouettes distinctes par villageois.
- Cartes projet (liens publics uniquement) dans le dialogue.
- Roster : Nathan / Theodo FinTech / CCAR-F, Où va mon argent, do-the-git-thing, GeoPrice, VetoLib, Lichii, Contact / Links.
- Aucune mention hors roster public.

**Preuve :** chaque PNJ ouvre sa carte ; les liens publics fonctionnent ; le fallback HTML contient les mêmes textes.

## Phase 4 — Polish, mobile, audio, perf, SEO

- Joystick virtuel + tap-to-move à 360px.
- Audio cozy optionnel, mute visible.
- 60 FPS desktop / 30+ FPS mobile.
- `prefers-reduced-motion` : caméra figée ou fallback 2D.
- Meta, titres, contenu indexable dans le tiroir.

**Preuve :** parcours mobile 360px ; Lighthouse / lecture sans WebGL du portfolio texte.

## Hors périmètre tant que la Phase 0 n’est pas verte

Multijoueur, éditeur de terrain, assets photoréalistes, post-process lourd, comptes utilisateurs.
