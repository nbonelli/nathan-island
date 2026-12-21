# Sources & Attributions

All facts, quotes, and principles in `do-the-git-thing` come from verified primary sources collected in December 2026.

## 1. xQc's Vibe-Coding Streams & "Do the git thing" (Dec 8–14, 2026)

- **xQc (Félix Lengyel)** — Twitch streamer who vibe-coded Roblox and Unreal Engine 5 games live with Claude Code and OpenAI Codex (peaking at 81,540 concurrent viewers on Dec 13–14, 2026), popularizing *"do the git thing"* (git checkpointing/syncing across multi-agent copies) and *"rage prompting"*.
  - Clip & lesson breakdown: [xQc AI Academy — "Do the git thing" (Ch. 13, Clip 25)](https://xqc.academy/git/do-the-git-thing)
  - Course archive: [xQc AI Academy — Prompt Godhood (33 lessons)](https://xqc.academy/prompt-godhood)
  - Coverage: [CryptoSlate — OpenAI's Codex chief shows xQc how to put up to 128 AI agents to work on his game](https://cryptoslate.com/openais-codex-chief-shows-xqc-how-to-put-up-to-128-ai-agents-to-work-on-his-game/)
  - Coverage: [NetInfluencer — xQc Turns Vibe Coding Into A Live Show](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/)
  - Analysis: [DataCamp — 7 Lessons From xQc's Vibe Coding Sessions](https://www.datacamp.com/blog/lessons-from-xqc-vibe-coding-sessions)
  - Analysis: [The Coding Gopher — What xQc's Vibe-Coding Stream Teaches About Building with AI Agents](https://thecodinggopher.substack.com/p/what-xqc-vibe-coding-teaches-about-ai-agents)

## 2. AI Engineers Who Joined or Commented on the Stream

- **Lauren Tan (`@poteto`, "Potato")** — Principal Engineer, Grok Bot at SpaceXSI. Coined *"generational prompter"* (viral clip, Dec 11, 2026) and joined xQc's Dec 14 Discord call live.
  - Stream advice: reference images + learning domain vocabulary, persistent iteration until target match, core loop / fun first before graphics, prompt-translator skill, capping local swarms ("don't swarm everything"), F5 live debug menu, 5 scrappy prototypes, saving repeated corrections as reusable skills.
  - Source: [xQc AI Academy — The Avengers of AI](https://xqc.academy/prompt-godhood/call-the-pros/avengers) · [10-min call breakdown by @alexmichael](https://x.com/alexmichael/status/2132289701050532012)
- **Thariq Shihipar (`@trq212`)** — OpenAI (formerly Claude Code at Anthropic). Joined xQc's Dec 14 Discord call live.
  - Stream advice: pick a style/scope the model can actually execute, why rage prompting works (injecting **entropy** to escape generic average outputs), record yourself playing/using the product and point at what you like, maintain a shared workspace **bible** every session reads.
  - Source: [xQc AI Academy — Prompt Godhood](https://xqc.academy/prompt-godhood) · [10-min call breakdown by @alexmichael](https://x.com/alexmichael/status/2132289701050532012)
- **Thibault "Tibo" Sottiaux (`@thsottiaux`)** — Codex & ChatGPT lead at OpenAI.
  - Stream intervention: showed xQc how to configure Codex to modify its own settings and scale parallel agents up to 128, with the explicit warning: *"Warning. Don't do this at home kids. This will destroy your usage."*
  - Source: [CryptoSlate (Dec 14, 2026)](https://cryptoslate.com/openais-codex-chief-shows-xqc-how-to-put-up-to-128-ai-agents-to-work-on-his-game/)
- **ThePrimeagen (`@ThePrimeagen`)** — Developer streamer who reacted to the arc and praised xQc's persistence and unfiltered iteration (*"Don't listen to anybody and just keep rage prompting"*).
  - Source: [NetInfluencer](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/)

## 3. Lauren Tan's Talk — *"All Code Is Slop (Except Mine)"*

- **Event:** AI Engineer CODE 2026, Main Stage (November 11, 2026).
- **Official talk page:** [ai.engineer/code/2026/talks/lauren-tan](https://ai.engineer/code/2026/talks/lauren-tan)
- **Video:** [YouTube — All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI](https://www.youtube.com/watch?v=O_zcc6Xl12g)
- **Official transcript:** [ai.engineer/api/code/reading-download/transcripts/lauren-tan.md](https://ai.engineer/api/code/reading-download/transcripts/lauren-tan.md)
- **Structured summary:** [With Agents — All Code Is Slop (Except Mine)](https://with-agents.dev/summaries/coding-with-agents/all-code-is-slop-except-mine-lauren-tan/)

## 4. Skill-Authoring Methodology — `writing-for-agents`

- **Author:** Matt Pocock (`mattpocock/skills`).
- **SKILL.md:** [github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md)
- **SKILL-MECHANICS.md:** [github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL-MECHANICS.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL-MECHANICS.md)
- Applied conventions: front-loaded context pointer in `description` (one trigger per branch), information hierarchy (ordered in-file steps → co-located in-file reference → progressively disclosed `references/` files), checkable and exhaustive completion criteria on every step, positive framing, pretrained leading words, zero no-ops or duplication.

## 5. Skill format, triggering, and progressive disclosure

- **Agent Skills specification** — `name` and `description` frontmatter, description up to 1024 characters, optional `references/` folder: [agentskills.io/specification](https://agentskills.io/specification)
- **Optimizing skill descriptions** — the description carries triggering; test with should-trigger and near-miss queries, several runs each: [agentskills.io/skill-creation/optimizing-descriptions](https://agentskills.io/skill-creation/optimizing-descriptions)
- **Anthropic — Skill authoring best practices** — concise `SKILL.md` under 500 lines, third-person descriptions, references one level deep, checklists for multi-step workflows: [platform.claude.com — Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- **Claude Code — Skills** — `when_to_use`, the 1,536-character listing cap, and troubleshooting a skill that does not trigger: [code.claude.com/docs/en/skills](https://code.claude.com/docs/en/skills)
