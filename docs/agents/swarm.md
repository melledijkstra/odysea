# Swarm Workflow

Conventions for parallel multi-issue agent runs using git worktrees.

## Worktrees & Dependencies

- Use one isolated git worktree per issue/PR so workers never collide on files or branches.
- Install worktree dependencies with `pnpm install --frozen-lockfile --prefer-offline --ignore-scripts` to avoid recompiling native `better-sqlite3` bindings on every worktree. Before running `local:ci` / `local:ci:agents` (whose root test suite runs `apps/server` tests), rebuild `sqlite3` with `pnpm --filter @odysea/server rebuild sqlite3`; before running Looper, rebuild `better-sqlite3` with `pnpm --filter looper rebuild better-sqlite3`.
- Remove and prune merged worktrees (`git worktree remove` + `git worktree prune`) once their PRs land.

## Branch Sequencing

- When a swarm includes a broad app-wide refactor alongside feature tickets targeting the same app, either land the refactor first or stack the feature branches on top of it to avoid guaranteed rebase conflicts.
