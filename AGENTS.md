# AGENTS.md

Instructions for every coding agent working in this repository.

## Project

Interactive 3D portfolio for **Nathan Bonelli**: a cozy miniature village on a gentle rolling-world island, inspired by *Animal Crossing: New Horizons*. Each NPC shares public information about Nathan or one of his public projects.

Stack: **Vite + TypeScript (strict) + Three.js**. No React. The bootable baseline is Phase 0 in `docs/PLAN.md`. The field vocabulary lives in `docs/BIBLE.md`.

Public links agents may cite: [GitHub nbonelli](https://github.com/nbonelli), [LinkedIn](https://www.linkedin.com/in/nathan-bonelli), [GeoPrice](https://www.geoprice.fr), [do-the-git-thing](https://github.com/nbonelli/do-the-git-thing), [Où va mon argent](https://github.com/nbonelli/ou-va-mon-argent), [Lichii](https://github.com/nbonelli/Lichii).

## Public NPC roster

Keep dialogue and cards inside this roster. Source of truth: `src/data/npcs.ts`.

| NPC role | Public topic |
|---|---|
| Nathan | Software engineer at **Theodo FinTech**. **Claude Certified Architect – Foundations (CCAR-F)**. Game-dev hobby via Nexuss. |
| Où va mon argent | Public-money explorer: French state budget, sourced figures, planned simulator. |
| do-the-git-thing | Nathan’s agent skill: align a fuzzy prompt in field terms, then prove the smallest loop. |
| GeoPrice | Chrome extension that compares Booking.com hotel prices across countries. [geoprice.fr](https://www.geoprice.fr) |
| VetoLib | Public project on Nathan’s roster (veterinary / clinic product). Do not invent metrics, clients, or private details. |
| Lichii | Open-source Vulkan/C++ contributions on the experimental Lichii emulator. |
| Expériences Pro (Clara) | **LegalPlace** (2 months, e-invoicing via PDP) · **Cetelem** (mobile credit-journey webapp) · Theodo FinTech / CCAR-F. |
| Contact / Links | GitHub, LinkedIn, and the public project URLs above. |

**Forbidden everywhere** (docs, code, NPC data, comments, commit messages): stay inside the public roster above. Do not add private employers, unpublished clients, unpublished metrics, or invented biography.

## Mandatory `do-the-git-thing` workflow

Skill locations (same `v0.3.0` tree):

- `.cursor/skills/do-the-git-thing/`
- `.claude/skills/do-the-git-thing/`
- `.agents/skills/do-the-git-thing/`

Install / refresh:

```bash
npx skills add nbonelli/do-the-git-thing@v0.3.0
# then copy the installed tree into the three folders above if the CLI only writes one of them
```

Whenever Nathan gives a **fuzzy or multi-part** prompt involving **3D asset generation, lighting/atmosphere, culling/occlusion/LOD/instancing, shaders, camera/controls, or features**, run the full loop:

1. **Detect** — Object / Change / Check for each item.
2. **Split** — one item, one reason.
3. **Align** — exact 3D field terms from `docs/BIBLE.md`, plus **2–3 levers** per fuzzy item.
4. **Single validation** — one rewritten prompt; wait for Nathan to accept or edit.
5. **Atomic git checkpoint** — baseline where the core loop runs.
6. **Core loop** — smallest operable scene a person can walk and use.
7. **Visual/runtime Evidence** — screenshot, recording, or running log for every named behavior.
8. **Trust Pyramid** — design boundary, then static check, then runtime evidence, prose last.
9. **Update `docs/BIBLE.md`** — accepted vocabulary, levers, and feature map.

A clear, small fix that already names the change and the check may skip Align. Everything else in the list above goes through the loop. Read the skill files before the first reply of such a turn.

## Cozy art direction (anti-AI-slop)

- Warm Animal Crossing daylight / golden-hour feel.
- Stylized low-poly **rounded** forms.
- Gentle **rolling-world** horizon curvature.
- Soft contact shadows.
- Crisp Animal Crossing-style **cream dialogue cards**.
- Palette: grass greens, sand, sky blue, warm wood, cream UI.
- Forbidden look: generic neon, purple glow, dark-mode Three.js demo clichés, chrome HUD, bloom soup.

## 3D performance and engineering budgets

- **≤ 60 draw calls** in the village view. Use `InstancedMesh` for trees, flowers, fences, and grass.
- **Frustum culling** on, plus **distance culling / LOD** for far props.
- Directional **shadow frustum** tightly fitted around the player / village, not the whole ocean.
- **60 FPS desktop**, **30+ FPS mobile**. HUD must remain usable at **360px** width.
- Accessible **non-3D fallback drawer** (“Quick Portfolio”) for SEO and `prefers-reduced-motion`.
- `renderer.info` is the runtime check for draw calls. Stay inside the budget before calling a visual change done.

## Git discipline

- Atomic **one-reason** commits. The subject names the reason.
- `npm run build` and TypeScript typecheck must pass **before** committing.
- Author commits as Nathan Bonelli only.
- **NEVER add `Co-authored-by:` trailers** or any co-author attribution.
- Do not commit `node_modules`, `dist`, secrets, or `.env`.

## Commands

```bash
npm install
npm run dev        # local island
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production bundle
npm run preview
```

## Where code lives

| Path | Role |
|---|---|
| `src/data/npcs.ts` | Public NPC roster and dialogue |
| `src/scene/` | Island, lights, instancing, rolling-world shader, culling |
| `src/game/` | Player, camera, input, proximity |
| `src/ui/` | Dialogue card, HUD, Quick Portfolio drawer |
| `docs/PLAN.md` | Phased roadmap |
| `docs/BIBLE.md` | 3D vocabulary and levers |
