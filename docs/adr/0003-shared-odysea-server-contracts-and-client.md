# 3. Shared Odysea Server Contracts and Typed Client Architecture

Date: 2026-12-02

## Status

Accepted

## Context

`apps/server` (Node.js + Express + SQLite via Knex) is evolving into the central backend for Odysea's personal productivity data (`focus-sessions`, and upcoming `habits`, `notes`, etc.) consumed by `apps/extension` as well as future clients (`apps/cli`, `apps/looper`).

Previously, data models had diverged across workspaces (`apps/server/src/types.ts` vs `apps/extension/src/db/focus.ts`), request validation in `apps/server` was hand-rolled per route, and there was no typed HTTP client for communicating with `apps/server`. As more tables and CRUD endpoints are added, duplicating types, validation rules, and `fetch` boilerplate across apps would increase drift and maintenance overhead.

## Decisions

1. **Colocate Shared Schemas in `@melledijkstra/api/schemas` Subpath**:
   - Export runtime schemas and inferred DTO types from a dedicated `./schemas` subpath entry in `@melledijkstra/api` (`packages/api/tsdown.config.ts` and `packages/api/package.json` `exports`), mirroring `@melledijkstra/toolbox/node`.
   - Do not create a separate workspace package yet. The subpath export keeps `apps/server` imports lightweight and pure (no `BaseClient`, `@melledijkstra/auth`, or `@melledijkstra/storage` bundled into the schemas entry) while avoiding new-package boilerplate.
   - Re-export the inferred DTO types from the root `@melledijkstra/api` entrypoint for convenience in frontend/client code.

2. **Use Zod as the Single Source of Truth**:
   - Manage `zod` in `pnpm-workspace.yaml` `catalog:` and declare it in `@melledijkstra/api` (and `@odysea/server` for Express validation middleware).
   - Define runtime validation schemas (e.g., `IdParamSchema`, `FocusSessionSchema`, `CreateFocusSessionInputSchema`, `UpdateFocusSessionInputSchema`) once and derive TypeScript types via `z.infer<...>`.

3. **Maintain Three-Layer Model Separation**:
   - **SQLite Row (server-private)**: Lives in `apps/server`, uses `snake_case` columns matching Knex migrations (e.g., `start_date_time`, JSON-serialized `tags`), and converts to/from API DTOs through a thin mapper.
   - **Wire / API DTO (shared)**: Lives in `@melledijkstra/api/schemas`, uses JSON-safe `camelCase` fields with ISO-8601 datetime strings.
   - **Local / IndexedDB Model (extension-private)**: Lives in `apps/extension`. Where local storage is already JSON-compatible (such as `focus` sessions storing ISO-8601 strings), it can directly use the shared DTO type; where local storage needs extra client-only fields or different shapes, it maps cleanly to/from the API DTO.

4. **Provide a Typed `OdyseaServerClient` in `@melledijkstra/api`**:
   - Implement `OdyseaServerClient` extending `BaseClient` in `packages/api/src/services/odysea.ts`, organized into resource namespaces (starting with `focusSessions`) with typed CRUD methods (`list`, `get`, `create`, `update`, `delete`).
   - Surface non-2xx HTTP responses clearly via a structured `OdyseaServerError` containing status code, error message, and optional validation details.

## Consequences

- **Positive**: Single source of truth for runtime validation and TypeScript types across `apps/server`, `apps/extension`, and other workspace apps.
- **Positive**: Lightweight subpath import (`@melledijkstra/api/schemas`) avoids pulling browser/auth dependencies into Node.js server code.
- **Positive**: Adding future resources (`habits`, `notes`, etc.) follows a repeatable pattern: schema in `packages/api/src/schemas/`, resource namespace on `OdyseaServerClient`, Knex migration + row mapper + validated Express router in `apps/server`.
- **Negative**: `@melledijkstra/api` must be built (`pnpm --filter @melledijkstra/api build`) before consumers resolve updated `./dist/schemas.*` artifacts (handled automatically by Turborepo task dependencies).
