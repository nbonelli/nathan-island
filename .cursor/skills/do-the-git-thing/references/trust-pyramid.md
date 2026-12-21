# Inverse trust pyramid

Follow this when step 6 of [`build.md`](build.md) fires: a fix corrects a class of mistake, or you are about to call an area done.

Encode the class at the highest layer that can express it. Pair a design boundary with the static check that protects it. Runtime evidence shows the remaining examples match. Prose is for a judgment call with no expression in design, checks, or evidence.

| Layer | Put the fix here | It holds |
|---|---|---|
| 1. Codebase design | APIs, module boundaries, directory layout | The path and the interface already tell the agent where the code belongs |
| 2. Static checks | Types, compilers, lint, dependency rules, unit tests | The class fails before runtime, and the error names the fix |
| 3. Runtime and formal evidence | A small verification CLI, property checks, a state diagram, a formal spec for a critical invariant | The running product shows the behavior |
| 4. Prose | One short rule in `AGENTS.md` or a skill | A judgment call that design, checks, and evidence leave open |

## Design

Give a nuance-heavy primitive a narrow API, and call that API from product code. The primitive is the one this field misuses: a raw effect hook in UI code, an unbound light in a scene, a destructive trim on a timeline. One helper, and a check whose error names that helper. Separate execution environments with top-level directories (`server/` and `client/`, `main/` and `renderer/`, `source/` and `output/`). Fail the check when an import or a write crosses a forbidden boundary.

## Static checks

Garden the existing occurrences, then add the check that blocks new ones, in that order, as one reason when both lock the same class. The commit lands when the core loop runs. Point the lint message at the approved pattern, as the Root cause rule in [`build.md`](build.md) requires.

## Runtime evidence

Prefer a reusable command inside the repo over a one-off script. Compare the evidence (short recordings, screenshots, traces, state diagrams) with the feature map in the bible. Move a critical invariant to a formal spec when a diagram and a property check still leave it implicit.

## Then raise concurrency

Add the check, garden the occurrences, and get runtime evidence green with a low revert rate. Then add workers, using the Swarm section of [`checkpoint.md`](checkpoint.md).
