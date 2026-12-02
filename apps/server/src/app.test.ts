import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import knex, { type Knex } from 'knex'
import { OdyseaServerClient, OdyseaServerError } from '@melledijkstra/api'
import {
  FocusSessionSchema,
  type FocusSession,
} from '@melledijkstra/api/schemas'
import { Logger } from '@melledijkstra/toolbox'
import { up as createInitialSchema } from '../migrations/20250412211018_initial_db_setup.ts'
import { up as unifyFocusSessions } from '../migrations/20261202000000_unify_focus_sessions.ts'
import { createApp, DEFAULT_CORS_ORIGINS } from './app.ts'
import {
  INVALID_SESSION_IDS,
  INVALID_SESSION_PAYLOADS,
  MINIMAL_SESSION_PAYLOAD,
  SESSION_WITH_ARRAY_ID_PAYLOAD,
  STALE_TIMESTAMP,
  UPDATED_SESSION_PAYLOAD,
  VALID_SESSION_PAYLOAD,
  WHITESPACE_FIELDS_PAYLOAD,
} from './fixtures/focus-sessions.ts'

async function startTestServer(db: Knex, logger?: Logger) {
  const app = createApp(db, { logger })
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
  const address = server.address() as AddressInfo
  const baseUrl = `http://127.0.0.1:${address.port}`
  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      }),
  }
}

describe('Odysea server', () => {
  let db: Knex
  let baseUrl: string
  let closeServer: (() => Promise<void>) | undefined

  beforeEach(async () => {
    db = knex({
      client: 'sqlite3',
      connection: { filename: ':memory:' },
      useNullAsDefault: true,
    })
    await createInitialSchema(db)
    await unifyFocusSessions(db)
    const started = await startTestServer(db, new Logger('test-server', true))
    baseUrl = started.baseUrl
    closeServer = started.close
  })

  afterEach(async () => {
    await closeServer?.()
    closeServer = undefined
    await db.destroy()
  })

  describe('GET /status', () => {
    it('returns 200 OK for GET /status', async () => {
      const res = await fetch(`${baseUrl}/status`)
      expect(res.status).toBe(200)
      expect(await res.text()).toBe('OK')
    })

    it('returns 404 for non-GET methods on /status', async () => {
      const res = await fetch(`${baseUrl}/status`, { method: 'POST' })
      expect(res.status).toBe(404)
    })

    it('allows the default Chrome extension origin and rejects untrusted origins via CORS', async () => {
      const allowedOrigin = DEFAULT_CORS_ORIGINS[0]
      const allowedRes = await fetch(`${baseUrl}/status`, {
        headers: { Origin: allowedOrigin },
      })
      expect(allowedRes.headers.get('access-control-allow-origin')).toBe(
        allowedOrigin
      )

      const untrustedRes = await fetch(`${baseUrl}/status`, {
        headers: { Origin: 'https://untrusted.example.com' },
      })
      expect(untrustedRes.headers.get('access-control-allow-origin')).toBeNull()
    })
  })

  describe('CRUD /focus-sessions', () => {
    it('returns an empty list initially', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual([])
    })

    it('creates, reads, lists, updates, and deletes a full focus session', async () => {
      // Create
      const createRes = await fetch(`${baseUrl}/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(VALID_SESSION_PAYLOAD),
      })
      expect(createRes.status).toBe(201)
      const created = FocusSessionSchema.parse(await createRes.json())
      expect(created.id).toBe(1)
      expect(created.topic).toBe(VALID_SESSION_PAYLOAD.topic)
      expect(created.startDateTime).toBe(VALID_SESSION_PAYLOAD.startDateTime)
      expect(created.endDateTime).toBe(VALID_SESSION_PAYLOAD.endDateTime)
      expect(created.totalDuration).toBe(VALID_SESSION_PAYLOAD.totalDuration)
      expect(created.habitId).toBe(VALID_SESSION_PAYLOAD.habitId)
      expect(created.taskId).toBe(VALID_SESSION_PAYLOAD.taskId)
      expect(created.tags).toEqual(VALID_SESSION_PAYLOAD.tags)

      // List
      const listRes = await fetch(`${baseUrl}/focus-sessions`)
      expect(listRes.status).toBe(200)
      expect(await listRes.json()).toEqual([created])

      // Get by ID
      const getRes = await fetch(`${baseUrl}/focus-sessions/${created.id}`)
      expect(getRes.status).toBe(200)
      expect(await getRes.json()).toEqual(created)

      // Seed an older updated_at timestamp to deterministically verify updatedAt changes on PUT
      await db('focus-sessions')
        .where({ id: created.id })
        .update({ updated_at: STALE_TIMESTAMP })

      // Update
      const updateRes = await fetch(`${baseUrl}/focus-sessions/${created.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(UPDATED_SESSION_PAYLOAD),
      })
      expect(updateRes.status).toBe(200)
      const updated = FocusSessionSchema.parse(await updateRes.json())
      expect(updated.id).toBe(created.id)
      expect(updated.topic).toBe(UPDATED_SESSION_PAYLOAD.topic)
      expect(updated.startDateTime).toBe(UPDATED_SESSION_PAYLOAD.startDateTime)
      expect(updated.endDateTime).toBe(UPDATED_SESSION_PAYLOAD.endDateTime)
      expect(updated.totalDuration).toBe(UPDATED_SESSION_PAYLOAD.totalDuration)
      expect(updated.habitId).toBe(UPDATED_SESSION_PAYLOAD.habitId)
      expect(updated.taskId).toBe(UPDATED_SESSION_PAYLOAD.taskId)
      expect(updated.tags).toEqual(UPDATED_SESSION_PAYLOAD.tags)
      expect(updated.createdAt).toBe(created.createdAt)
      expect(updated.updatedAt).not.toBe(STALE_TIMESTAMP)

      // Delete
      const deleteRes = await fetch(`${baseUrl}/focus-sessions/${created.id}`, {
        method: 'DELETE',
      })
      expect(deleteRes.status).toBe(204)

      // Verify deleted
      const afterDeleteRes = await fetch(
        `${baseUrl}/focus-sessions/${created.id}`
      )
      expect(afterDeleteRes.status).toBe(404)
    })

    it('creates a minimal focus session omitting optional fields', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(MINIMAL_SESSION_PAYLOAD),
      })
      expect(res.status).toBe(201)
      const created = FocusSessionSchema.parse(await res.json())
      expect(created.topic).toBeUndefined()
      expect(created.habitId).toBeUndefined()
      expect(created.taskId).toBeUndefined()
      expect(created.tags).toBeUndefined()
    })

    it('trims topic, taskId, and tags whitespace on POST', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(WHITESPACE_FIELDS_PAYLOAD),
      })
      expect(res.status).toBe(201)
      const created = (await res.json()) as FocusSession
      expect(created.topic).toBe(WHITESPACE_FIELDS_PAYLOAD.topic?.trim())
      expect(created.taskId).toBe(WHITESPACE_FIELDS_PAYLOAD.taskId?.trim())
      expect(created.tags).toEqual(['review', 'ci'])
    })

    it('ignores an array id field in POST body instead of rejecting or crashing', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(SESSION_WITH_ARRAY_ID_PAYLOAD),
      })
      expect(res.status).toBe(201)
      const created = FocusSessionSchema.parse(await res.json())
      expect(created.id).toBe(1)
      expect(created.totalDuration).toBe(
        SESSION_WITH_ARRAY_ID_PAYLOAD.totalDuration
      )
      expect(created.topic).toBe(SESSION_WITH_ARRAY_ID_PAYLOAD.topic)
    })

    it('works end-to-end through OdyseaServerClient', async () => {
      const client = new OdyseaServerClient(baseUrl)

      expect(await client.focusSessions.list()).toEqual([])

      const created = await client.focusSessions.create(VALID_SESSION_PAYLOAD)
      expect(created.id).toBe(1)
      expect(created.topic).toBe(VALID_SESSION_PAYLOAD.topic)

      expect(await client.focusSessions.get(created.id)).toEqual(created)

      const updated = await client.focusSessions.update(
        created.id,
        UPDATED_SESSION_PAYLOAD
      )
      expect(updated.topic).toBe(UPDATED_SESSION_PAYLOAD.topic)

      await client.focusSessions.delete(created.id)
      await expect(client.focusSessions.get(created.id)).rejects.toThrow(
        OdyseaServerError
      )
    })
  })

  describe('validation and 404 handling', () => {
    it('rejects POST with no body', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`, { method: 'POST' })
      expect(res.status).toBe(400)
      const data = (await res.json()) as { error: string; details: unknown[] }
      expect(data.error).toBeTruthy()
      expect(Array.isArray(data.details)).toBe(true)
    })

    it.each(INVALID_SESSION_PAYLOADS)(
      'rejects POST with $label',
      async ({ body }) => {
        const res = await fetch(`${baseUrl}/focus-sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        expect(res.status).toBe(400)
        const data = (await res.json()) as { error: string; details: unknown[] }
        expect(data.error).toBeTruthy()
        expect(Array.isArray(data.details)).toBe(true)
      }
    )

    it('rejects PUT with no body without crashing', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions/1`, { method: 'PUT' })
      expect(res.status).toBe(400)
      const data = (await res.json()) as { error: string }
      expect(data.error).toBeTruthy()
    })

    it.each(INVALID_SESSION_PAYLOADS)(
      'rejects PUT with $label',
      async ({ body }) => {
        const res = await fetch(`${baseUrl}/focus-sessions/1`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        expect(res.status).toBe(400)
        const data = (await res.json()) as { error: string; details: unknown[] }
        expect(data.error).toBeTruthy()
        expect(Array.isArray(data.details)).toBe(true)
      }
    )

    it.each(INVALID_SESSION_IDS)(
      'rejects invalid session ID "%s" across GET, PUT, and DELETE',
      async (invalidId) => {
        const [getRes, putRes, delRes] = await Promise.all([
          fetch(`${baseUrl}/focus-sessions/${invalidId}`),
          fetch(`${baseUrl}/focus-sessions/${invalidId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(VALID_SESSION_PAYLOAD),
          }),
          fetch(`${baseUrl}/focus-sessions/${invalidId}`, {
            method: 'DELETE',
          }),
        ])
        expect(getRes.status).toBe(400)
        expect(putRes.status).toBe(400)
        expect(delRes.status).toBe(400)
      }
    )

    it('returns 404 when getting, updating, or deleting a nonexistent session', async () => {
      const [getRes, putRes, delRes] = await Promise.all([
        fetch(`${baseUrl}/focus-sessions/9999`),
        fetch(`${baseUrl}/focus-sessions/9999`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(VALID_SESSION_PAYLOAD),
        }),
        fetch(`${baseUrl}/focus-sessions/9999`, {
          method: 'DELETE',
        }),
      ])
      expect(getRes.status).toBe(404)
      expect(putRes.status).toBe(404)
      expect(delRes.status).toBe(404)
    })
  })

  describe('error handling middleware', () => {
    it('returns 400 JSON for malformed JSON body', async () => {
      const res = await fetch(`${baseUrl}/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      })
      expect(res.status).toBe(400)
      const data = (await res.json()) as { error: string }
      expect(data.error).toBeTruthy()
    })

    it('forwards async database rejections to centralized 500 error middleware', async () => {
      await db.schema.dropTable('focus-sessions')
      const res = await fetch(`${baseUrl}/focus-sessions`)
      expect(res.status).toBe(500)
      const data = (await res.json()) as { error: string }
      expect(data.error).toContain('no such table')
    })
  })
})
