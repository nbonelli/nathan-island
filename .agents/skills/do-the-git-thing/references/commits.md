# Atomic commits

Follow this before every commit. The checkpoint protocol lives in [`checkpoint.md`](checkpoint.md). Garden and Root cause live in [`build.md`](build.md). This file is how a commit is cut, and what the lines inside it owe clean code.

**Done when:** the commit has one reason, contains only the hunks that reason needs, the message states that reason, the core loop still runs at that commit, and every clean-code rule below holds for the lines the commit keeps. A scrappy prototype commit is done when it has one reason, keeps credentials off the commit, and the prototype runs.

## One reason

An atomic commit is one reason a reader can revert on its own.

- A behavior change, a rename or move, and a formatting sweep are three commits.
- The commit includes every file that reason needs, and no other dirty hunk. Stage those hunks.
- Reverting it removes that reason and leaves the parent running.
- The subject is imperative and names the reason. The body carries the why when the subject cannot. The message matches the diff. When the repo already has a message style, match it.
- A published commit stays. The fix is a new commit. Amend only a commit that exists on this machine alone, and that no other worker has.

The core loop still runs at that commit. A test-first pair is two commits: the test that names the behavior, then the change that makes it pass. The subject of the first commit says the test is the reason.

A scrappy prototype may be a sketch: one file, short-lived names, constants in one place. The sketch still has one reason, keeps credentials off the commit, and runs. Clean-code rules below apply to the lines you keep after the user picks.

## History the next agent can read

The log is a prompt. Each subject is a step.

The commit contains the source that reason needs. Credentials, local env, and build products stay on the machine. When the project has no ignore rule for them, add that rule in its own commit.

An edit outside the reason waits for its own commit.

## Clean code, in the lines this commit keeps

- **Names.** A name says what the thing is for, in this field's words.
- **Functions.** One thing, at one level of abstraction, with few arguments. A boolean flag is two functions.
- **Side effects.** The name covers them. A function that answers a question leaves state alone.
- **One reason to change.** A module changes for one reason. Two reasons are two modules, and usually two commits.
- **Seams.** A new case extends a seam that already exists. The caller depends on the operations it uses. A substitute still meets the caller's expectations. High-level policy talks to an interface, and the concrete detail sits behind it. A function talks to its collaborators, not through their internals.
- **Duplication.** Share code when both copies change for the same reason. Two similar blocks with different reasons stay separate.
- **Errors.** A failure stays visible to the caller. The code that handles an error has that handling as its job.
- **Shape.** New lines match the formatting of the file they sit in.
- **Tests.** When a test can lock the behavior, it rides in the same commit as that behavior, or in the test-first commit just before it. A test is fast, independent of the others, repeatable, and it decides pass or fail itself.
