# Reframe

Follow this on the same turn as Align in [`SKILL.md`](../SKILL.md), when Detect has marked at least one item underspecified.

This form is the step. It runs with no other skill installed. When the user invokes an installed `/in-your-own-words`, `/reframe`, or `/sharpen`, still run this form in the same message. That skill may add; this form stays.

## Rules

- **Golden rule.** Leave what is already clear as the user wrote it. Work only on the fuzzy items.
- **One block, one validation.** Return the whole request as one rewritten prompt: clear items kept word for word, fuzzy items replaced by their precise version. Ask once, for the whole block.
- **Field words.** Name the exact field, then translate each fuzzy adjective into the configurable levers practitioners of that field tune, with one plain sentence per lever. Take the terms from the project bible, then the codebase, then the field's standard vocabulary.

## Form

1. If the words could name more than one problem, list two or three. For each, give the field lever and its meaning in one plain sentence. Say which reading their words and their files support.
2. Rewrite only the fuzzy items, in those terms. Each rewritten item carries the goal, a check that can pass or fail, and the proof to show. Leave the how to the agent. Leave taste and product choices to the user. Where two readings still change the build, the item tells the agent to prototype those options and recommend one from what it observed.
3. Assemble the single block in the order of the Split list, and end with one line asking the user to accept or edit.

## Examples

The field changes. The form does not.

### 1. Lighting / 3D

Rough request: "donne une lumière sympa à la scène"

You want the scene's lighting to look good, and "sympa" can mean several things.

Field: 3D lighting and rendering.

- **Global illumination** — light bounces between surfaces, so shadows pick up nearby color.
- **Color grading** — the mood sits in the final image, through contrast, tint, and curves.
- **Post-processing** — effects applied after rendering, such as bloom, depth of field, or vignette.
- **Bloom** — bright areas glow softly into their surroundings.
- **Ray tracing** — light paths are simulated, for accurate shadows and reflections.

"Sympa" alone supports soft bounce plus a light grade. Pick the levers, or edit them.

Rewritten prompt: "Add one bounce of global illumination, a soft bloom on bright sources, and a light warm grade. Keep the current lamps. Done when the character stays readable in the darkest corner. Show the current frame next to the new one."

Reply yes, or edit the prompt.

### 2. Frontend UI

Rough request: "make the save feel instant, no spinner hell."

You want save to feel done on the click, with no spinner wait.

Field: frontend UI, perceived performance.

- **Optimistic UI** — the screen shows success before the server answers, and rolls back if the request fails.
- **Pending state** — the control shows an honest wait.
- **Stale-while-revalidate** — the screen paints the data it has, then refreshes.

"Feel instant" supports optimistic UI.

Rewritten prompt: "On save, show the item immediately and roll it back if the request fails. Done when a person can use the list without wondering whether the click landed. Show a screenshot right after the click, and a recording of the rollback when the request fails."

Reply yes, or edit the prompt.

### 3. Backend / API performance

Rough request: "l'API est trop lente, rends-la rapide"

You want the API to answer faster, and "rapide" does not say which endpoint or which target.

Field: backend API performance.

- **Profiling** — measuring where each request spends its time, before changing anything.
- **N+1 queries** — one query per item instead of one query for all items, a common cause of slow lists.
- **Caching** — keeping a computed answer to reuse it, in memory or in a store such as Redis.
- **Pagination** — returning results in pages instead of the whole set.
- **p95 latency** — the response time that 95 % of requests stay under, a checkable target.

"Trop lente" supports profiling first, then the lever the profile points at.

Rewritten prompt: "Profile the slowest endpoints and report where the time goes. Fix the cause the profile shows, for example N+1 queries, caching, or pagination. Done when the p95 latency of those endpoints is under 200 ms on the same dataset. Show the before and after profile."

Reply yes, or edit the prompt.

### 4. Multi-part request

Rough request: "ajoute un bouton Export CSV dans le header, garde le thème sombre actuel, et rends la page plus moderne"

Split:

```
Items:
1. Add an Export CSV button in the header — clear
2. Keep the current dark theme — clear
3. Make the page more modern — field: frontend UI / visual design — fuzzy
```

Items 1 and 2 are clear and stay as written. Only item 3 is worked on.

You want the page to look more modern, and "moderne" can mean several things.

Field: frontend UI, visual design.

- **Typographic scale** — a consistent set of font sizes and weights that sets hierarchy.
- **Spacing scale** — a fixed set of gaps and paddings, so layout feels even.
- **Design tokens** — named colors, radii, and shadows reused across components.

"Moderne" supports a tighter type and spacing scale with consistent tokens.

Rewritten prompt, one block:

```
1. Add an Export CSV button in the header.
2. Keep the current dark theme.
3. Make the page more modern: apply one typographic scale, one spacing scale, and shared design tokens for radii and shadows, without changing the dark theme. Done when headings, body, and buttons follow the same scale. Show the page before and after.
```

Reply yes, or edit the block.
