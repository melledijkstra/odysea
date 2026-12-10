import { afterEach, describe, expect, it, vi } from 'vitest'
import { EXTENSION_ID, UNSPLASH_URL } from './constants.ts'
import { dummyUnsplashPhoto } from './fixtures/unsplash-photo.ts'
import { createApp } from './main.ts'
import type { Env } from './types.ts'

function jsonPhotoResponse(): Response {
  return new Response(JSON.stringify(dummyUnsplashPhoto), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubFetch(
  impl: (input: string | URL | Request) => Promise<Response>
): void {
  vi.stubGlobal('fetch', vi.fn(impl))
}

function requestDailyImage(
  path = '/api/daily-image',
  env: Env = { UNSPLASH_API_KEY: 'dummy-secret-key' }
): Promise<Response> {
  return Promise.resolve(
    createApp().request(
      path,
      { headers: { 'x-extension-id': EXTENSION_ID } },
      env
    )
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('serverless app', () => {
  it('GET / returns health text', async () => {
    const res = await createApp().request('/')

    expect(res.status).toBe(200)
    expect(await res.text()).toBe('Hey there!')
  })

  it('GET /api/daily-image returns 403 when x-extension-id header is missing or invalid', async () => {
    const app = createApp()

    const missingRes = await app.request('/api/daily-image')
    expect(missingRes.status).toBe(403)
    const missingBody = await missingRes.json()
    expect(missingBody.message).toBe('Forbidden: Invalid extension ID')

    const invalidRes = await app.request('/api/daily-image', {
      headers: { 'x-extension-id': 'wrong-extension-id' },
    })
    expect(invalidRes.status).toBe(403)
    const invalidBody = await invalidRes.json()
    expect(invalidBody.extension_id).toBe('wrong-extension-id')
  })

  it('GET /api/daily-image returns 500 when UNSPLASH_API_KEY is not configured', async () => {
    const res = await requestDailyImage('/api/daily-image', {})

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(typeof body.message).toBe('string')
  })

  it('GET /api/daily-image returns upstream Unsplash photo JSON on happy path', async () => {
    let requestedUrl: URL | undefined
    stubFetch((input) => {
      requestedUrl = new URL(input.toString())
      return Promise.resolve(jsonPhotoResponse())
    })

    const res = await requestDailyImage()

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')?.includes('application/json')).toBe(
      true
    )
    expect(await res.json()).toEqual(dummyUnsplashPhoto)
    expect(requestedUrl).toBeDefined()
    expect(`${requestedUrl!.origin}${requestedUrl!.pathname}`).toBe(
      UNSPLASH_URL
    )
    expect(requestedUrl!.searchParams.get('orientation')).toBe('landscape')
    expect(requestedUrl!.searchParams.get('client_id')).toBe('dummy-secret-key')
  })

  it('GET /api/daily-image only forwards allowlisted Unsplash query parameters', async () => {
    let requestedUrl: URL | undefined
    stubFetch((input) => {
      requestedUrl = new URL(input.toString())
      return Promise.resolve(jsonPhotoResponse())
    })

    const res = await requestDailyImage(
      '/api/daily-image?query=mountains&collections=123,456&topics=nature&username=alexexample&content_filter=high&featured=true&evil=dropme&count=10&client_id=attacker-key&orientation=portrait'
    )

    expect(res.status).toBe(200)
    expect(requestedUrl).toBeDefined()
    expect(requestedUrl!.searchParams.get('query')).toBe('mountains')
    expect(requestedUrl!.searchParams.get('collections')).toBe('123,456')
    expect(requestedUrl!.searchParams.get('topics')).toBe('nature')
    expect(requestedUrl!.searchParams.get('username')).toBe('alexexample')
    expect(requestedUrl!.searchParams.get('content_filter')).toBe('high')
    expect(requestedUrl!.searchParams.get('featured')).toBe('true')
    expect(requestedUrl!.searchParams.get('evil')).toBeNull()
    expect(requestedUrl!.searchParams.get('count')).toBeNull()
    expect(requestedUrl!.searchParams.get('orientation')).toBe('landscape')
    expect(requestedUrl!.searchParams.get('client_id')).toBe('dummy-secret-key')
  })

  it('GET /api/daily-image returns 502 when upstream Unsplash responds with non-OK status', async () => {
    stubFetch(() =>
      Promise.resolve(new Response('Rate Limit Exceeded', { status: 429 }))
    )

    const res = await requestDailyImage()

    expect(res.status).toBe(502)
    const body = await res.json()
    expect(typeof body.message).toBe('string')
  })

  it('GET /api/daily-image returns 502 when fetching from upstream Unsplash throws', async () => {
    stubFetch(() => Promise.reject(new Error('network connection reset')))

    const res = await requestDailyImage()

    expect(res.status).toBe(502)
    const body = await res.json()
    expect(body.message).toBe('Bad Gateway')
  })

  it('GET /api/daily-image redacts UNSPLASH_API_KEY from logs and error responses', async () => {
    const secretKey = 'super-secret-unsplash-key'
    const capturedLogs: string[] = []
    const capturedErrors: string[] = []

    vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      capturedLogs.push(args.map(String).join(' '))
    })
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      capturedErrors.push(args.map(String).join(' '))
    })

    stubFetch(() => Promise.resolve(jsonPhotoResponse()))
    const happyRes = await requestDailyImage('/api/daily-image?query=forest', {
      UNSPLASH_API_KEY: secretKey,
    })
    expect(happyRes.status).toBe(200)

    stubFetch((input) =>
      Promise.reject(new Error(`Request failed for ${input.toString()}`))
    )
    const errorRes = await requestDailyImage('/api/daily-image?query=forest', {
      UNSPLASH_API_KEY: secretKey,
    })
    expect(errorRes.status).toBe(502)
    expect((await errorRes.text()).includes(secretKey)).toBe(false)

    expect(capturedLogs.length).toBeGreaterThan(0)
    expect(capturedErrors.length).toBeGreaterThan(0)
    for (const line of [...capturedLogs, ...capturedErrors]) {
      expect(line.includes(secretKey)).toBe(false)
    }
  })
})
