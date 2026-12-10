import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import type { AuthClient } from '@melledijkstra/auth'
import { SpotifyApiClient } from './spotify'
import { SPOTIFY_PLAYBACK_STATE_FIXTURE } from '../fixtures/spotify'
import { createMockResponse } from '../test-utils'

describe('SpotifyApiClient', () => {
  let fetchSpy: MockInstance
  let client: SpotifyApiClient
  let mockAuth: AuthClient

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    mockAuth = {
      getAuthToken: vi.fn().mockResolvedValue('test-spotify-token'),
    } as unknown as AuthClient
    client = new SpotifyApiClient(mockAuth)

    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('204 No Content handling', () => {
    it('returns undefined for 204 No Content on getPlaybackState (idle session)', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: true,
          status: 204,
          statusText: 'No Content',
          headers: new Headers(),
        })
      )

      const state = await client.getPlaybackState()
      expect(state).toBeUndefined()
    })

    it('resolves cleanly for 204 No Content on player mutation endpoints', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: true,
          status: 204,
          statusText: 'No Content',
          headers: new Headers(),
        })
      )

      await expect(client.play()).resolves.toBeUndefined()
      await expect(client.pause()).resolves.toBeUndefined()
      await expect(client.nextTrack()).resolves.toBeUndefined()
      await expect(client.previousTrack()).resolves.toBeUndefined()
      await expect(client.toggleShuffle(true)).resolves.toBeUndefined()
      await expect(client.toggleRepeatMode('track')).resolves.toBeUndefined()
    })
  })

  describe('200 OK JSON responses', () => {
    it('returns parsed playback state on 200 OK', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          data: SPOTIFY_PLAYBACK_STATE_FIXTURE,
        })
      )

      const state = await client.getPlaybackState()
      expect(state).toEqual(SPOTIFY_PLAYBACK_STATE_FIXTURE)
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.spotify.com/v1/me/player',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-spotify-token',
          }),
        })
      )
    })
  })

  describe('non-2xx HTTP error handling', () => {
    it('throws an informative error with Spotify error message and reason', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 404,
          statusText: 'Not Found',
          data: {
            error: {
              status: 404,
              message: 'Player command failed: No active device found',
              reason: 'NO_ACTIVE_DEVICE',
            },
          },
        })
      )

      await expect(client.play()).rejects.toThrow(
        'Spotify API error (404): Player command failed: No active device found (NO_ACTIVE_DEVICE)'
      )
    })

    it('throws an informative error with Spotify error message when no reason is provided', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          data: {
            error: {
              status: 401,
              message: 'The access token expired',
            },
          },
        })
      )

      await expect(client.getPlaybackState()).rejects.toThrow(
        'Spotify API error (401): The access token expired'
      )
    })

    it('falls back to statusText when error body is not JSON', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          headers: new Headers({ 'content-type': 'text/plain' }),
        })
      )

      await expect(client.nextTrack()).rejects.toThrow(
        'Spotify API error (429): Too Many Requests'
      )
    })

    it('returns false from transferPlaybackDevice when API responds with non-2xx', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 403,
          statusText: 'Forbidden',
          data: {
            error: {
              status: 403,
              message: 'Player command failed: Premium required',
              reason: 'PREMIUM_REQUIRED',
            },
          },
        })
      )

      const result = await client.transferPlaybackDevice('device-1')
      expect(result).toBe(false)
    })
  })
})
