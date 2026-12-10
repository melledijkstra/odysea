# Cloudflare Workers Serverless Development

Serverless API proxy for the Odysea ecosystem, running on Cloudflare Workers with [Hono](https://hono.dev/) and [Wrangler](https://developers.cloudflare.com/workers/wrangler/).

## Development

1. Copy `.env.example` to `.dev.vars` and fill in `UNSPLASH_API_KEY`:
   ```sh
   cp .env.example .dev.vars
   ```
2. Start the local Workers dev server:
   ```sh
   pnpm --filter @odysea/serverless dev
   ```

## Testing, Linting & Typechecking

```sh
pnpm --filter @odysea/serverless test
pnpm --filter @odysea/serverless lint
pnpm --filter @odysea/serverless typecheck
```

## Deployment

### Manual

Set the production secret (first-time setup):

```sh
pnpm --filter @odysea/serverless exec wrangler secret put UNSPLASH_API_KEY
```

Deploy the Worker:

```sh
pnpm --filter @odysea/serverless deploy
```

### Automatic (GitHub Actions)

Merges to `main` touching `apps/serverless/**` automatically deploy via [.github/workflows/deploy-serverless.yml](../../.github/workflows/deploy-serverless.yml). Configure `CLOUDFLARE_API_TOKEN` in GitHub repository secrets.
