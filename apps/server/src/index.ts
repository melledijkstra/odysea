import dotenv from 'dotenv'
import { Logger, parsePort } from '@melledijkstra/toolbox'
import { createApp } from './app.ts'
import { db } from './db.ts'

dotenv.config()

const logger = new Logger('server')
const envOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const app = createApp(db, {
  logger,
  corsOrigins: envOrigins.length > 0 ? envOrigins : undefined,
})
const port = parsePort(process.env.PORT, 3000)

app.listen(port, () => {
  logger.log(`Odysea Server running on port ${port}`)
})
