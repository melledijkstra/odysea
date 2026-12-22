# 4. Shared Task Domain Package and Provider Orchestrator

Date: 2026-12-22

## Status

Accepted

## Context

Odysea wants one unified task experience across Odysea-native tasks, Google Tasks and GitHub Issues/PRs, first in `apps/extension` and later in `apps/cli`. Each source has its own data model, ID scheme, auth state and feature set (for example, GitHub has no due dates or hard deletes, and Google Tasks has no priorities or tags). If every app wrote its own merging, filtering and capability rules, those rules would drift apart and the business logic would get tied to UI concerns such as Svelte stores, TanStack Query, toasts and OAuth prompts.

## Decisions

1. **New `@melledijkstra/domain` workspace package with one subpath per domain**:
   - `packages/domain` exports `.` and `./tasks` (dual ESM/CJS via `tsdown`, mirroring `@melledijkstra/api`). Later domains (`/notes`, `/habits`, `/focus`) get their own subpaths.
   - Entrypoints are browser- and Node-safe: no `node:*`, `process`, UI frameworks, query libraries, CLI frameworks, interactive OAuth or notifications. The package extends the base (non-Node) tsconfig so Node globals fail typechecking.
   - It depends only on `@melledijkstra/storage` (`IStorage`) and `@melledijkstra/toolbox`. `@melledijkstra/api` is allowed, but it gets added only when provider adapters need it.

2. **Canonical model + `TaskProvider` adapter contract**:
   - `Task` and `TaskCollection` use ISO-8601 timestamp strings so results can be serialised into any `IStorage` backend.
   - Each source implements `TaskProvider` (it takes external IDs and returns canonical objects) and declares `TaskProviderCapabilities`.

3. **Scoped IDs `<provider>:<externalId>`, split on the first `:`**:
   - A scoped ID routes any mutation to the provider that owns it. Provider IDs must not contain `:`, which leaves external IDs free to contain it (`github:owner/repo#42`, `google:list/task`).

4. **`TaskManager` orchestrator**:
   - Cross-provider reads run concurrently via `Promise.allSettled` and return `AggregatedResult<T>` (`{ items, failures }`), so a failing or unauthenticated provider never hides data from healthy ones.
   - Filtering and deterministic sorting (due date → priority → `updatedAt` desc → ID) run after aggregation, so Smart Views behave the same across providers.
   - Mutations are checked against `capabilities` (and `collection.canCreateTask` / `canDelete`) before the provider is called. Unsupported writes throw instead of being silently dropped.
   - Errors are normalised into the typed `TaskDomainError` taxonomy (`AUTH_REQUIRED`, `UNSUPPORTED_CAPABILITY`, `NOT_FOUND`, `VALIDATION_ERROR`, `PROVIDER_ERROR`). Callers decide how to present them.
   - Raw provider reads can optionally be cached in any `IStorage` with a TTL. Keys are namespaced per provider, and every write invalidates only the provider it touched.

## Consequences

- **Positive**: Apps get one tested orchestration layer. Adding a new task source means writing a `TaskProvider` adapter only.
- **Positive**: Partial failures and unsupported operations are typed, so UIs can show "connect account" or disable actions based on the error code or the declared capabilities.
- **Negative**: Filtering happens after providers return their tasks. Only `collectionExternalId` and `includeCompleted` are passed down to providers, so large sources may over-fetch until more of the query is pushed down.
- **Negative**: Consumers must build `@melledijkstra/domain` before resolving `dist/` artifacts. Turborepo task dependencies handle this.
