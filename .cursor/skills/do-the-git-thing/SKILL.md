---
name: do-the-git-thing
description: "Turns rough, multi-part, or everyday-language requests into precise work in the user's field, then builds and proves them. Use when starting a feature, prototype, or vibe-coding session whose prompt is vague (\"make it nicer\", \"rends ça plus moderne\", \"do the git thing\"), bundles several changes or topics, or mixes clear and fuzzy parts, in any software or media field. Not for a clear, small fix that already names what to change and how to check it, such as a typo, a rename, or a one-line bug fix."
when_to_use: "Example requests: \"donne une lumière sympa à la scène\"; \"make the save feel instant, no spinner hell\"; \"ajoute un bouton Export CSV, garde le thème sombre, et rends la page plus moderne\"; \"I want to vibe-code a small game but I don't know where to start\"."
---

Fix the inner loop before you scale the outer loop.

The field is the one the user brought: an interface, a service, a desktop tool, a 3D scene, an edit, a game, or another craft. Use that field's words, its tunable constants, and its notion of a result someone can operate.

## Detect

On a new session and any turn whose goal is a new problem, fill three slots for each item from the user's words, earlier accepted messages, and discovery reads:

- **Object** — what changes
- **Change** — the new behavior, value, or treatment
- **Check** — the observation that shows the change landed

A discovery read may fill Object. Change fills only when the request names the new behavior, value, or treatment. Check fills when the request names the observation, or when the named change is itself the observation: a value, a rename, a flag. A convention found in the files is a reading for Align, and leaves Change empty. A slot filled only by guessing is empty. Two fills that would change the build leave the item underspecified.

An item is specified when all three slots fill and one build follows. A request whose items are all specified continues at [`references/build.md`](references/build.md) on this turn. A request with at least one underspecified item goes through Split, then Align. The tree stays as it is until the user accepts that message. This turn ends on that message.

A correction inside an accepted prompt continues at the build step it changes.

**Done when:** each item's slots are filled or named empty, and the tree is unchanged.

## Split

When the prompt holds more than one change, topic, or field, split it into atomic items before Align. One item is one object, one change, and one check.

```
Items:
1. <item> — Object / Change / Check — field: <field> — clear | fuzzy
2. <item> — Object / Change / Check — field: <field> — clear | fuzzy
```

Keep this numbered list visible, updated with each item's status, until Evidence has a proof for every item.

**Done when:** every request in the prompt appears exactly once in the list, no item mixes two reasons, and each item is marked clear or fuzzy.

## Align

Golden rule: leave what is already clear as the user wrote it. Do not restate it as a question, and do not rewrite it. Work only on the fuzzy items: a missing slot, two readings that change the build, or an everyday adjective that hides a field term.

### 1. In your own words

Restate in one or two sentences, in the user's language, the goals and the problem behind the fuzzy items. This step is the whole of `/in-your-own-words`, written here.

### 2. Field words

For each fuzzy item, find the field's exact terms in this order: the project bible (`BIBLE.md` or `docs/bible.md`) when it exists, then the names already used in the codebase, then the standard terms practitioners of that field use.

1. Name the exact field of the item: frontend UI, backend API, performance, 3D lighting, video editing, game feel, or another craft.
2. Translate each fuzzy adjective ("nice", "sympa", "modern", "smooth", "fast", "clean") into the configurable technical levers practitioners of that field tune.
3. Give two or three levers, each with one plain sentence saying what it changes.

A field term is a word from the user's craft. A file name, function name, or local skill name is a reading for the agent after acceptance.

### 3. Reframe

On that same turn, follow [`references/reframe.md`](references/reframe.md). Read that file before the first reply.

The first user-facing message holds, in the user's language:

1. the restatement of the fuzzy items;
2. for each fuzzy item, two or three field levers with one plain sentence each, and the reading the words and files support;
3. one rewritten prompt in a single block: every clear item kept as the user wrote it, and each fuzzy item replaced by its precise version, with a check that can pass or fail and the proof to show;
4. one line asking the user to accept or edit the block, once, for the whole request.

**Done when:** that message holds those parts, every clear item is unchanged, the tree is unchanged, and the turn ends.

After the user accepts that block, or edits it, follow [`references/build.md`](references/build.md).

## Load when

Every reference is linked here directly. Read a file when its condition holds.

| File | Load when |
|---|---|
| [`references/reframe.md`](references/reframe.md) | Align runs: at least one item is fuzzy |
| [`references/build.md`](references/build.md) | Every item is specified, or the user accepted the rewritten block |
| [`references/checkpoint.md`](references/checkpoint.md) | No git baseline, uncommitted mixed work, or workers on different commits |
| [`references/commits.md`](references/commits.md) | Before each commit |
| [`references/trust-pyramid.md`](references/trust-pyramid.md) | A fix corrects a class of mistake, or an area is about to be called done |
| [`references/sources.md`](references/sources.md) | Citing where a practice comes from |
