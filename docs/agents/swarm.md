# Swarm Workflow

Conventions for parallel multi-issue agent runs using git worktrees.

## Worktrees & Dependencies

- Use one isolated git worktree per issue/PR so workers never collide on files or branches.
- In worktrees that do not modify `apps/server`, install dependencies with `pnpm install --frozen-lockfile --offline --ignore-scripts` (matching CI) to avoid recompiling native `better-sqlite3` bindings on every worktree.
- Remove and prune merged worktrees (`git worktree remove` + `git worktree prune`) once their PRs land.

## Branch Sequencing

- When a swarm includes a broad app-wide refactor alongside feature tickets targeting the same app, either land the refactor first or stack the feature branches on top of it to avoid guaranteed rebase conflicts.
