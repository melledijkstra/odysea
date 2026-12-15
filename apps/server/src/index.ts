import 'dotenv/config'
import { Logger, parsePort } from '@melledijkstra/toolbox'
import { createApp } from './app.ts'
import { DEFAULT_PORT, resolveHost } from './config.ts'
import { db } from './db.ts'

const logger = new Logger('server')
const envOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const app = createApp(db, {
  logger,
  corsOrigins: envOrigins.length > 0 ? envOrigins : undefined,
})
const host = resolveHost(process.env)
const port = parsePort(process.env.PORT, DEFAULT_PORT)

app.listen(port, host, () => {
  logger.log(`Odysea Server running on http://${host}:${port}`)
})
