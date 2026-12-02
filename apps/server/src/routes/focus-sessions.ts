import { Router } from 'express'
import type { Knex } from 'knex'
import { isRecord, nonEmptyString } from '@melledijkstra/toolbox'
import type { FocusSession } from '../types.ts'

const FOCUS_SESSIONS_TABLE = 'focus-sessions'

function parseSessionId(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    return undefined
  }
  const id = Number.parseInt(raw, 10)
  return id > 0 && Number.isSafeInteger(id) ? id : undefined
}

function parseFocusSessionPayload(
  body: unknown
): { duration: number; task: string } | undefined {
  if (!isRecord(body)) {
    return undefined
  }
  const { duration } = body
  const task = nonEmptyString(body.task)
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration <= 0 ||
    !task
  ) {
    return undefined
  }
  return { duration, task }
}

export function createFocusSessionsRouter(db: Knex): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    const sessions = await db<FocusSession>(FOCUS_SESSIONS_TABLE).select('*')
    res.json(sessions)
  })

  router.post('/', async (req, res) => {
    const payload = parseFocusSessionPayload(req.body)
    if (!payload) {
      res.status(400).json({
        error:
          'Valid duration (positive integer) and non-empty task are required',
      })
      return
    }
    const [session] = await db<FocusSession>(FOCUS_SESSIONS_TABLE)
      .insert(payload)
      .returning('*')
    res.status(201).json(session)
  })

  router.get('/:id', async (req, res) => {
    const id = parseSessionId(req.params.id)
    if (id === undefined) {
      res.status(400).json({ error: 'Invalid session ID' })
      return
    }
    const session = await db<FocusSession>(FOCUS_SESSIONS_TABLE)
      .select('*')
      .where({ id })
      .first()
    if (!session) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(session)
  })

  router.put('/:id', async (req, res) => {
    const id = parseSessionId(req.params.id)
    if (id === undefined) {
      res.status(400).json({ error: 'Invalid session ID' })
      return
    }
    const payload = parseFocusSessionPayload(req.body)
    if (!payload) {
      res.status(400).json({
        error:
          'Valid duration (positive integer) and non-empty task are required',
      })
      return
    }
    const [session] = await db<FocusSession>(FOCUS_SESSIONS_TABLE)
      .where({ id })
      .update({ ...payload, updated_at: db.fn.now() })
      .returning('*')
    if (!session) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(session)
  })

  router.delete('/:id', async (req, res) => {
    const id = parseSessionId(req.params.id)
    if (id === undefined) {
      res.status(400).json({ error: 'Invalid session ID' })
      return
    }
    const deleted = await db<FocusSession>(FOCUS_SESSIONS_TABLE)
      .where({ id })
      .del()
    if (!deleted) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.status(204).send()
  })

  return router
}
