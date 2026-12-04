import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { OdyseaServerClient, OdyseaServerError } from './odysea'
import { createMockResponse } from '../test-utils'
import {
  FULL_CREATE_FOCUS_SESSION_INPUT,
  SAMPLE_FOCUS_SESSION,
  UPDATED_FOCUS_SESSION,
  UPDATED_FOCUS_SESSION_INPUT,
  VALIDATION_ERROR_BODY,
} from '../fixtures/focus-sessions'

const SERVER_BASE_URL = 'https://odysea.example.test'

describe('OdyseaServerClient', () => {
  let fetchSpy: MockInstance
  let client: OdyseaServerClient

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch')
    client = new OdyseaServerClient(`${SERVER_BASE_URL}/`)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('normalizes trailing slashes in baseUrl', () => {
    expect(client.getBaseUrl()).toBe(SERVER_BASE_URL)
  })

  describe('focusSessions', () => {
    it('lists focus sessions', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: [SAMPLE_FOCUS_SESSION] })
      )

      const sessions = await client.focusSessions.list()

      expect(sessions).toEqual([SAMPLE_FOCUS_SESSION])
      expect(fetchSpy).toHaveBeenCalledWith(
        `${SERVER_BASE_URL}/focus-sessions`,
        expect.objectContaining({
          headers: expect.objectContaining({ accept: 'application/json' }),
        })
      )
    })

    it('gets a focus session by id', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: SAMPLE_FOCUS_SESSION })
      )

      const session = await client.focusSessions.get(1)

      expect(session).toEqual(SAMPLE_FOCUS_SESSION)
      expect(fetchSpy).toHaveBeenCalledWith(
        `${SERVER_BASE_URL}/focus-sessions/1`,
        expect.anything()
      )
    })

    it('creates a focus session', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ status: 201, data: SAMPLE_FOCUS_SESSION })
      )

      const created = await client.focusSessions.create(
        FULL_CREATE_FOCUS_SESSION_INPUT
      )

      expect(created).toEqual(SAMPLE_FOCUS_SESSION)
      expect(fetchSpy).toHaveBeenCalledWith(
        `${SERVER_BASE_URL}/focus-sessions`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            accept: 'application/json',
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(FULL_CREATE_FOCUS_SESSION_INPUT),
        })
      )
    })

    it('updates a focus session', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: UPDATED_FOCUS_SESSION })
      )

      const updated = await client.focusSessions.update(
        1,
        UPDATED_FOCUS_SESSION_INPUT
      )

      expect(updated).toEqual(UPDATED_FOCUS_SESSION)
      expect(fetchSpy).toHaveBeenCalledWith(
        `${SERVER_BASE_URL}/focus-sessions/1`,
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            accept: 'application/json',
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(UPDATED_FOCUS_SESSION_INPUT),
        })
      )
    })

    it('deletes a focus session', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ status: 204, statusText: 'No Content' })
      )

      await expect(client.focusSessions.delete(1)).resolves.toBeUndefined()
      expect(fetchSpy).toHaveBeenCalledWith(
        `${SERVER_BASE_URL}/focus-sessions/1`,
        expect.objectContaining({
          method: 'DELETE',
        })
      )
    })

    it('throws OdyseaServerError with structured details on JSON error response', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 400,
          statusText: 'Bad Request',
          data: VALIDATION_ERROR_BODY,
        })
      )

      await expect(
        client.focusSessions.create(FULL_CREATE_FOCUS_SESSION_INPUT)
      ).rejects.toMatchObject({
        name: 'OdyseaServerError',
        status: 400,
        statusText: 'Bad Request',
        message: VALIDATION_ERROR_BODY.error,
        details: VALIDATION_ERROR_BODY.details,
      })
    })

    it('throws OdyseaServerError with fallback message on non-JSON error response', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 502,
          statusText: 'Bad Gateway',
          headers: new Headers({ 'content-type': 'text/plain' }),
        })
      )

      let caught: unknown
      try {
        await client.focusSessions.list()
      } catch (err) {
        caught = err
      }

      expect(caught).toBeInstanceOf(OdyseaServerError)
      expect(caught).toMatchObject({
        status: 502,
        statusText: 'Bad Gateway',
        message: 'Request failed with status 502 Bad Gateway',
        details: undefined,
      })
    })
  })
})
