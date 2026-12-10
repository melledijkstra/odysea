import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { dailyImageHandler } from './handlers/dailyImageHandler.ts'
import { ALLOWED_ORIGIN } from './constants.ts'
import type { Env } from './types.ts'

export function createApp(): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>()

  app.use(
    '*',
    cors({
      origin: ALLOWED_ORIGIN,
      maxAge: 3600,
    })
  )

  app.get('/', (c) => {
    return c.text('Hey there!')
  })

  app.get('/api/daily-image', dailyImageHandler)

  return app
}

export const app = createApp()

export default app
