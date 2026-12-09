# AI Agent Documentation

Meta-guidance and navigation pointers for AI agents working in this repository.

## Context Pointers

- **Domain & Architecture**: Read `CONTEXT.md` (and `docs/adr/` for architectural decisions). See `docs/agents/domain.md`.
- **Coding & Review Standards**: Before opening or reviewing a PR, read `CODING_STANDARDS.md`.
- **Issue Tracker**: Issues live in GitHub. See `docs/agents/issue-tracker.md`.
- **Swarm Runs**: When running parallel workers in git worktrees, read `docs/agents/swarm.md`.

## Workflow Guardrails

- **Explicit Confirmation**: After a planning, design, or grilling session, explicitly confirm with the user before writing code or transitioning to an implementation workflow.
- **Package Manager & Verification**: Use `pnpm` (not `npm`). Run `pnpm run format:fix` to format, and verify with `pnpm run local:ci` before committing. In container VMs where `turbo` fails with `Exec format error (os error 8)`, run `pnpm run local:ci:agents` instead.
- **Document Contributions**: Update `CONTEXT.md` or relevant comments when introducing new features or architectural changes.

## Extension Inspection & Testing

- **Built-in IDE Browser / Chrome DevTools (Preferred)**: Use the Antigravity IDE built-in browser or Chrome DevTools for interactive testing, debugging, and visual inspection of extension pages (`chrome-extension://...`) and Storybook.
- **Automated Verification**: Run Playwright E2E tests via `pnpm --filter @odysea/extension test:e2e`.
- **Storybook UI Inspection**: Run Storybook on port 6006 via `pnpm --filter @odysea/extension storybook`.
