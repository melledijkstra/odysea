import { Router } from 'express'
import type { Knex } from 'knex'
import {
  CreateFocusSessionInputSchema,
  IdParamSchema,
  UpdateFocusSessionInputSchema,
} from '@melledijkstra/api/schemas'
import {
  toFocusSessionDto,
  toFocusSessionWriteRow,
} from '../mappers/focus-sessions.ts'
import { parseBody, parseParams } from '../middleware/validate.ts'
import type { FocusSessionRow } from '../types.ts'

const FOCUS_SESSIONS_TABLE = 'focus-sessions'

export function createFocusSessionsRouter(db: Knex): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    const rows = await db<FocusSessionRow>(FOCUS_SESSIONS_TABLE).select('*')
    res.json(rows.map(toFocusSessionDto))
  })

  router.post('/', async (req, res) => {
    const payload = parseBody(CreateFocusSessionInputSchema, req.body, res)
    if (!payload) {
      return
    }
    const now = new Date().toISOString()
    const [row] = await db<FocusSessionRow>(FOCUS_SESSIONS_TABLE)
      .insert({
        ...toFocusSessionWriteRow(payload),
        created_at: now,
        updated_at: now,
      })
      .returning('*')
    res.status(201).json(toFocusSessionDto(row))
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
    const row = await db<FocusSessionRow>(FOCUS_SESSIONS_TABLE)
      .select('*')
      .where({ id: params.id })
      .first()
    if (!row) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(toFocusSessionDto(row))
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
    const [row] = await db<FocusSessionRow>(FOCUS_SESSIONS_TABLE)
      .where({ id: params.id })
      .update({
        ...toFocusSessionWriteRow(payload),
        updated_at: new Date().toISOString(),
      })
      .returning('*')
    if (!row) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(toFocusSessionDto(row))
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
    const deleted = await db<FocusSessionRow>(FOCUS_SESSIONS_TABLE)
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
