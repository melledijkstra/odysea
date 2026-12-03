import { Router } from 'express'
import type { Knex } from 'knex'
import {
  CreateFocusSessionInputSchema,
  IdParamSchema,
  UpdateFocusSessionInputSchema,
  type FocusSession,
} from '@melledijkstra/api/schemas'
import { parseJsonFields, serializeJsonFields } from '../db-json.ts'
import { parseBody, parseParams } from '../middleware/validate.ts'

const FOCUS_SESSIONS_TABLE = 'focus-sessions'
const JSON_COLUMNS = ['tags'] as const satisfies readonly (keyof FocusSession)[]

function deserializeRow(row: Record<string, unknown>): FocusSession {
  return parseJsonFields<FocusSession>(row, JSON_COLUMNS)
}

export function createFocusSessionsRouter(db: Knex): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    const rows =
      await db<Record<string, unknown>>(FOCUS_SESSIONS_TABLE).select('*')
    res.json(rows.map(deserializeRow))
  })

  router.post('/', async (req, res) => {
    const payload = parseBody(CreateFocusSessionInputSchema, req.body, res)
    if (!payload) {
      return
    }
    const now = new Date().toISOString()
    const [row] = await db<Record<string, unknown>>(FOCUS_SESSIONS_TABLE)
      .insert({
        ...serializeJsonFields(payload, JSON_COLUMNS),
        createdAt: now,
        updatedAt: now,
      })
      .returning('*')
    res.status(201).json(deserializeRow(row))
  })

  router.get('/:id', async (req, res) => {
    const params = parseParams(
      IdParamSchema,
      req.params,
      res,
      'Invalid session ID'
    )
    if (!params) {
      return
    }
    const row = await db<Record<string, unknown>>(FOCUS_SESSIONS_TABLE)
      .select('*')
      .where({ id: params.id })
      .first()
    if (!row) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(deserializeRow(row))
  })

  router.put('/:id', async (req, res) => {
    const params = parseParams(
      IdParamSchema,
      req.params,
      res,
      'Invalid session ID'
    )
    if (!params) {
      return
    }
    const payload = parseBody(UpdateFocusSessionInputSchema, req.body, res)
    if (!payload) {
      return
    }
    const [row] = await db<Record<string, unknown>>(FOCUS_SESSIONS_TABLE)
      .where({ id: params.id })
      .update({
        topic: null,
        habitId: null,
        taskId: null,
        tags: null,
        ...serializeJsonFields(payload, JSON_COLUMNS),
        updatedAt: new Date().toISOString(),
      })
      .returning('*')
    if (!row) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(deserializeRow(row))
  })

  router.delete('/:id', async (req, res) => {
    const params = parseParams(
      IdParamSchema,
      req.params,
      res,
      'Invalid session ID'
    )
    if (!params) {
      return
    }
    const deleted = await db(FOCUS_SESSIONS_TABLE)
      .where({ id: params.id })
      .del()
    if (!deleted) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.status(204).send()
  })

  return router
}
