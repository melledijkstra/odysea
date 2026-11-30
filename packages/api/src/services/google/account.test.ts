import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import { GoogleAccountApiClient } from './account'
import { GOOGLE_ACCOUNT_FIXTURE } from '../../fixtures/google'
import { createMockResponse } from '../../test-utils'

describe('GoogleAccountApiClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches account info using a TokenProvider', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({ data: GOOGLE_ACCOUNT_FIXTURE })
    )

    const client = new GoogleAccountApiClient(() => 'account-token')
    const result = await client.fetchAccountInfo()

    expect(result).toEqual(GOOGLE_ACCOUNT_FIXTURE)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer account-token',
        }),
      })
    )
  })
})
