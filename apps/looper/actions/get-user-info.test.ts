import { afterEach, describe, expect, it, vi } from 'vitest'
import { getUserInfo } from './get-user-info.js'
import { mockActionContext, mockGoogleAccount } from '../fixtures/actions.js'

describe('getUserInfo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches account info using GoogleAccountApiClient with the bearer token', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockGoogleAccount), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    )

    const result = await getUserInfo(mockActionContext, {
      token: 'test-access-token',
    })

    expect(result).toEqual(mockGoogleAccount)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-access-token',
        }),
      })
    )
  })

  it('throws when Google Account API returns a non-OK response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Unauthorized', { status: 401 })
    )

    await expect(
      getUserInfo(mockActionContext, { token: 'expired-token' })
    ).rejects.toThrow(/Failed to fetch user info from Google API/)
  })
})
