import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DAILY_IMAGE_ENDPOINT, EXTENSION_ID_HEADER } from '@melledijkstra/api'
import browser from 'webextension-polyfill'
import { UnsplashClient } from './unsplash'

describe('Extension UnsplashClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('sets the shared EXTENSION_ID_HEADER from browser.runtime.id', () => {
    const client = new UnsplashClient()
    const headers = client.getHeaders()
    expect(headers.get(EXTENSION_ID_HEADER)).toBe(browser.runtime.id)
  })

  it('fetches from the shared DAILY_IMAGE_ENDPOINT', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'img-1',
          urls: { full: 'https://example.com/1.jpg' },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    )

    const client = new UnsplashClient()
    await client.fetchUnsplashImage()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [requestUrl, requestInit] = fetchMock.mock.calls[0]
    expect(String(requestUrl)).toContain(DAILY_IMAGE_ENDPOINT)
    expect((requestInit?.headers as Headers).get(EXTENSION_ID_HEADER)).toBe(
      browser.runtime.id
    )
  })
})
