# Checkpoint

Follow this when step 3 of [`build.md`](build.md) fires: no git baseline, an uncommitted experiment on the tree, or workers on different commits.

1. Initialize or verify git, including when the user does not know git. Say what you did in one plain sentence.
2. When the tree mixes reasons, cut it into one-reason commits with [`commits.md`](commits.md). A tree whose core loop does not run stays uncommitted until a slice runs.
3. The baseline is the latest commit where the core loop runs. Land that commit before spawning or redirecting a worker.
4. Put every active worker on that commit before giving it a new task.
5. When an experiment breaks the build, return to that commit and continue from the clean tree.

## Swarm

Parallel work is an independent prototype or a module with a single owner. Coupled work stays in one loop, because those workers need the same context.

Raise the number of workers only after the inner loop is green, and only inside the machine and token budget. A local swarm in the tens or hundreds saturates the machine and the usage budget. Grow past a handful once each worker has its own files and runtime evidence is already routine.
