import express, { type ErrorRequestHandler, type Express } from 'express'
import cors from 'cors'
import type { Knex } from 'knex'
import { getErrorMessage, isRecord, Logger } from '@melledijkstra/toolbox'
import { createFocusSessionsRouter } from './routes/focus-sessions.ts'

export const DEFAULT_CORS_ORIGINS = [
  'chrome-extension://kaeibbjbbioodhkpgclmhdhnoggcikhi',
]

export interface CreateAppOptions {
  logger?: Logger
  corsOrigins?: string[]
}

function isHttpError(err: unknown): err is { status: number } {
  return (
    isRecord(err) &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 600
  )
}

export function createApp(db: Knex, options: CreateAppOptions = {}): Express {
  const logger = options.logger ?? new Logger('server')
  const corsOrigins = options.corsOrigins ?? DEFAULT_CORS_ORIGINS

  const app = express()
  app.disable('x-powered-by')
  app.use(cors({ origin: corsOrigins }))
  app.use(express.json())

  app.get('/status', (_req, res) => {
    res.status(200).send('OK')
  })

  app.use('/focus-sessions', createFocusSessionsRouter(db))

  const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(err)
      return
    }
    const status = isHttpError(err) ? err.status : 500
    if (status >= 500) {
      logger.error('Unhandled error:', err)
    }
    res.status(status).json({ error: getErrorMessage(err) })
  }

  app.use(errorHandler)

  return app
}
