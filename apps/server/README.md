# Odysea Server

The Odysea Server is a backend service for the Odysea ecosystem. It provides APIs for managing focus sessions and serves as the foundation for the application's server-side functionality.

## Features

- RESTful API for managing database CRUD operations.
- SQLite database integration using Knex.js.
- Environment configuration with `.env` files.
- Lightweight and fast development with TypeScript and Express.

## Installation

```bash
pnpm install --filter @odysea/server...
pnpm --filter @odysea/server... build
pnpm --filter @odysea/server migrate
```

## Configuration

Copy `.env.example` to `.env` (or place `.env` at the repo root when running under `webapp@odysea.service`):

| Variable        | Default                                               | Description                                                                    |
| --------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `HOST`          | `127.0.0.1`                                           | Interface to bind (`127.0.0.1` is recommended when using `tailscale serve`).   |
| `PORT`          | `3000`                                                | Port the HTTP server listens on.                                               |
| `DATA_DIR`      | `~/data/odysea`                                       | Directory where `odysea.db` is stored (matches `raspberrypi` backup defaults). |
| `DATABASE_PATH` | `<DATA_DIR>/odysea.db`                                | Explicit SQLite file path override (takes precedence over `DATA_DIR`).         |
| `CORS_ORIGIN`   | `chrome-extension://kaeibbjbbioodhkpgclmhdhnoggcikhi` | Comma-separated list of allowed CORS origins.                                  |

## Running on Raspberry Pi (`webapp@.service`)

The repository root includes an executable `start.sh` compatible with the `raspberrypi` repo's `webapp@.service` systemd unit:

```bash
sudo systemctl enable --now webapp@odysea.service
tailscale serve --bg http://127.0.0.1:3000
```
