# Coding Standards

Judgement-call engineering standards for PR reviews and pre-PR self-checks. Mechanical rules (formatting, `any`, nested ternaries, `void fn()`, unused disable directives) are enforced by Prettier and ESLint.

## Workspace Reuse

Before writing a local helper function or UI primitive, inspect the live workspace barrels for existing utilities or components to reuse or extend:

- Utilities: `packages/toolbox/src/index.ts` (and `packages/toolbox/src/node/index.ts` for Node-only helpers)
- UI components: `packages/ui/src/svelte/index.ts`

## Code Quality & Linting

- Resolve ESLint and TypeScript issues at the root rather than suppressing them with `eslint-disable`, `@ts-ignore`, or `@ts-expect-error`.
- Use `unknown` with proper type narrowing when a value's shape is genuinely dynamic; ask the user if the right type is unclear.
- Use `getBrowserLocale()` from `@melledijkstra/toolbox` for `Intl` formatting rather than hardcoding a locale such as `'en-US'`.

## UI & Component Architecture

- **Pure UI Components**: Keep UI components pure and presentational — decoupled from API clients, queries, stores, or business logic. Pass plain props and callbacks from container components so UI components stay easy to test and render in Storybook.
- **Single Responsibility**: Keep orchestrator components thin. When a component switches between distinct modes or widgets (e.g., clock modes), let each mode component own its own calculation, timer, and visibility lifecycle.
- **Svelte Class Expressions**: Avoid `condition && 'class-name'` in Svelte `class` attributes or template strings, as it can evaluate to a literal `'false'` class. Return an empty string instead (`condition ? 'class-name' : ''`).

## Testing

- **Test Scope**: Test logic in the package that owns and implements it. Avoid writing unit tests for utilities imported from another workspace package (such as `@melledijkstra/toolbox`).
- **Test Fixtures**: Store test fixtures in a `fixtures/` directory (e.g., `src/fixtures/`) rather than defining fixture payloads inline in test files.
- **Dummy Data**: Use dummy/placeholder information in all tests, fixtures, and mocks (placeholder names, emails, usernames, dates, and repository data).
- **Avoid Duplication**: Extract repeated request or mock setup into local test helpers so new code stays under SonarCloud's 3% duplication limit.

## GitHub Actions

- **Pin Actions by Commit SHA**: Pin `uses:` entries in `.github/workflows/` to full commit SHAs with a trailing `# vX.Y.Z` version comment (required by Sonar). Resolve the latest release SHA via `gh api` rather than copying older pins from existing workflows.
