# 3. Shared Odysea Server Contracts and Typed Client Architecture

Date: 2026-12-02

## Status

Accepted

## Context

`apps/server` (Node.js + Express + SQLite via Knex) is evolving into the central backend for Odysea's personal productivity data (`focus-sessions`, and upcoming `habits`, `notes`, etc.) consumed by `apps/extension` as well as future clients (`apps/cli`, `apps/looper`).

Previously, data models had diverged across workspaces (`apps/server/src/types.ts` vs `apps/extension/src/db/focus.ts`), request validation in `apps/server` was hand-rolled per route, and there was no typed HTTP client for communicating with `apps/server`. As more tables and CRUD endpoints are added, duplicating types, validation rules, and mapping/transform boilerplate across layers would increase drift and maintenance overhead.

## Decisions

1. **Colocate Shared Schemas in `@melledijkstra/api/schemas` Subpath**:
   - Export runtime schemas and inferred types from a dedicated `./schemas` subpath entry in `@melledijkstra/api` (`packages/api/tsdown.config.ts` and `packages/api/package.json` `exports`), mirroring `@melledijkstra/toolbox/node`.
   - Do not create a separate workspace package yet. The subpath export keeps `apps/server` imports lightweight and pure (no `BaseClient`, `@melledijkstra/auth`, or `@melledijkstra/storage` bundled into the schemas entry) while avoiding new-package boilerplate.
   - Consumers across `apps/server`, `apps/extension`, and other apps import schemas and inferred types directly from `@melledijkstra/api/schemas` (no local re-exports or root-entrypoint duplication).

2. **Use Zod as the Single Source of Truth with Shared Primitives**:
   - Manage `zod` in `pnpm-workspace.yaml` `catalog:` and declare it in `@melledijkstra/api` (and `@odysea/server` for Express validation middleware).
   - Extract reusable primitives (`PositiveIntSchema`, `IsoDateTimeSchema`, `TrimmedNonEmptyStringSchema`, `TagsSchema`, `IdParamSchema`, `BaseEntitySchema`, `EntityInput<T>`, `defineEntitySchemas`) into `packages/api/src/schemas/common.ts` so upcoming resources (`habits`, `notes`, etc.) share consistent validation rules.
   - Define each resource once via `defineEntitySchemas(...)`, producing its entity schema (`FocusSessionSchema`) and a single shared input schema (`FocusSessionInputSchema`) without separate create/update schemas or types per model (using `EntityInput<T>` for write payloads).

3. **Unify the Data Model Across Database, Server, and Clients**:
   - Use the **exact same `camelCase` field names and ISO-8601 datetime strings** across SQLite columns, the Express HTTP API, and client storage (such as IndexedDB in `apps/extension`).
   - Model optional fields as `.nullish()` (`T | null | undefined`) in the shared Zod schemas so SQLite `NULL` values match the shared model directly without per-model row types, field-renaming mappers, or null-stripping wrappers.
   - For structured fields that SQLite cannot store natively (such as `tags: string[]`), use a single tiny generic JSON-column helper (`apps/server/src/db-json.ts`) rather than per-model mappers.

4. **Provide a Typed `OdyseaServerClient` in `@melledijkstra/api`**:
   - Implement `OdyseaServerClient` extending `BaseClient` in `packages/api/src/services/odysea.ts`, organized into resource namespaces (starting with `focusSessions`) with typed CRUD methods (`list`, `get`, `create`, `update`, `delete`).
   - Surface non-2xx HTTP responses clearly via a structured `OdyseaServerError` containing status code, error message, and optional validation details.

## Consequences

- **Positive**: Single unified model and validation contract across SQLite, `apps/server`, `apps/extension`, and future workspace apps — eliminating per-model row types and mapping/transform boilerplate.
- **Positive**: Lightweight subpath import (`@melledijkstra/api/schemas`) avoids pulling browser/auth dependencies into Node.js server code.
- **Positive**: Adding future resources (`habits`, `notes`, etc.) follows a repeatable pattern: compose schemas from `common.ts` in `packages/api/src/schemas/`, add a resource namespace on `OdyseaServerClient`, and add a matching `camelCase` Knex migration + validated Express router in `apps/server`.
- **Negative**: `@melledijkstra/api` must be built (`pnpm --filter @melledijkstra/api build`) before consumers resolve updated `./dist/schemas.*` artifacts (handled automatically by Turborepo task dependencies).
