# Odysea Context

This is a monorepo housing a personal productivity ecosystem created by Melle Dijkstra. It contains multiple applications and shared packages managed via `pnpm` workspaces and Turborepo.

## Project Structure

The codebase is organized into two main directories: `apps/` for deployable applications, and `packages/` for shared libraries and configuration.

### Apps (`apps/`)

- **`extension`**: A browser extension built with Svelte 5. It provides a customizable new-tab page with various modules.
- **`serverless`**: Serverless functions running on Cloudflare Workers using the Hono framework. Used to proxy API calls that require sensitive secrets (e.g., Unsplash API keys).
- **`server`**: A Node.js + Express backend designed to run on a Raspberry Pi. It connects to a local SQLite database using Knex.js for persistent data storage.
- **`cli`**: Command-line interface utilities for the ecosystem.
- **`looper`**: A Node.js app which runs persistently in the background via native user services (`launchd` on macOS, `systemd --user` on Linux). It runs workflows on a schedule using XDG config/data directories (`~/.config/looper`, `~/.local/share/looper`).
- **`scraper`**: A Node.js web scraping toolkit built with Crawlee, Playwright, and Turndown for extracting web content into structured datasets and Markdown files.

### Packages (`packages/`)

Shared libraries published/consumed under the `@melledijkstra/*` scope:

- **`api`** (`@melledijkstra/api`): Shared API base clients (`BaseClient`, `ApiKeyBaseClient`, `TokenBaseClient`), typed service clients (`OdyseaServerClient`, Geolocation, GitHub `GithubApiClient`, Spotify, Unsplash `UnsplashClient`, OpenWeatherMap, and Google APIs: Account, Gmail including `sendEmail`, Health, Photos, Tasks), and the lightweight `@melledijkstra/api/schemas` subpath exporting unified Zod schemas and inferred types (see `docs/adr/0003-shared-odysea-server-contracts-and-client.md`).
- **`auth`** (`@melledijkstra/auth`): OAuth2 authentication client (`AuthClient`) and provider configurations (GitHub, Google, Google Health, Spotify) on the browser-safe root entrypoint, plus a Node-specific `@melledijkstra/auth/node` subpath (`CliAuthFlowHandler`).
- **`config`** (`@melledijkstra/config`): Shared tooling configurations exported via subpaths:
  - ESLint: `eslint/base.ts`, `eslint/node.ts`, `eslint/web.ts`, `eslint/svelte.ts`
  - TypeScript: `tsconfig/base.json`, `tsconfig/node.json`
  - Prettier (`prettier/base.ts`), Vitest (`vitest/base.ts`), tsdown (`tsdown/base.ts`), Svelte (`svelte/svelte.config.ts`), and Storybook (`storybook/preview.ts`)
- **`domain`** (`@melledijkstra/domain`): Browser- and Node-safe shared business logic, one subpath per domain. `@melledijkstra/domain/tasks` holds the canonical task & collection model (`Task`, `TaskCollection`, `TaskStatus`, `TaskPriority`, `TaskProviderCapabilities`), scoped IDs (`<provider>:<externalId>`, split on the first `:` via `formatScopedId` / `parseScopedId`), the typed `TaskDomainError` taxonomy (`TaskAuthError`, `TaskCapabilityError`, `TaskNotFoundError`, `TaskValidationError`, `TaskProviderError`), and the `TaskManager` orchestrator that unifies `TaskProvider` adapters (Odysea, Google Tasks, GitHub) with partial-failure aggregated reads (`{ items, failures }`), Smart View filtering/sorting, upfront capability validation, and an opt-in `IStorage` TTL cache invalidated on writes.
- **`extension`** (`@melledijkstra/extension`): Reusable browser extension utilities (navigation, tabs, messaging, auth flow handler, storage) and a `@melledijkstra/extension/testing` subpath (`createWebExtensionMock`) for Vitest mocks.
- **`storage`** (`@melledijkstra/storage`): Storage and repository abstractions (`MemoryStorage`, `LocalStorage`, `WebCacheStorage`) plus a Node-specific `@melledijkstra/storage/node` subpath (`FileStorage`).
- **`toolbox`** (`@melledijkstra/toolbox`): General utility functions (browser, date, error helpers such as `getErrorMessage`, `Logger`, `parsePort`, string helpers such as `slugify` and `capitalize`, timer/time utilities, weather helpers) plus a Node-specific `@melledijkstra/toolbox/node` subpath (XDG/path helpers).
- **`ui`** (`@melledijkstra/ui`): Shared Svelte 5 UI components exported via `@melledijkstra/ui/svelte` (alongside `@melledijkstra/ui/utils` and `@melledijkstra/ui/styles.css`), built with Bits UI and TailwindCSS (including brand icons, `AnalogClock`, `AuthButton`, `DotCalendar`, `SearchBar`, `Tracker`, `Notification`, and core form/layout primitives).

## Preferred Technology Stack

- **Package Manager**: pnpm
- **Monorepo Tooling**: Turborepo
- **Frontend**: Svelte 5, Vite, Bits UI, TailwindCSS
- **Backend**: Node.js, Express, SQLite
- **Testing**: Vitest
- **Code Quality**: Prettier for formatting, eslint for code quality, TypeScript for strict typing

## Conventions & Rules

1. **TypeScript First**: Ensure all new API and UI components are strictly typed.
2. **Svelte 5**: Follow modern Svelte 5 conventions for component development in frontend apps.
3. **Environment Variables**: Sensitive data such as API keys must be loaded from environment variables (e.g., in `apps/serverless`).
4. **Testing**: Add or update unit tests using `pnpm test` when modifying functionality.
5. **Architecture Decisions**: Document significant structural changes in `docs/adr/`.
