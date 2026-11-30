import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import { GoogleAccountApiClient, type Account } from './account'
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
    const account: Account = {
      name: 'Melle Dijkstra',
      picture: 'https://example.com/avatar.png',
      email: 'melle@example.com',
      given_name: 'Melle',
      family_name: 'Dijkstra',
    }
    fetchSpy.mockResolvedValue(createMockResponse({ data: account }))

    const client = new GoogleAccountApiClient(() => 'account-token')
    const result = await client.fetchAccountInfo()

    expect(result).toEqual(account)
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
