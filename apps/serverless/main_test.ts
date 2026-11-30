import { assertEquals, assertExists } from '@std/assert'
import { EXTENSION_ID, UNSPLASH_URL } from './constants.ts'
import { dummyUnsplashPhoto } from './fixtures/unsplash-photo.ts'
import { createApp } from './main.ts'

function withEnv(
  key: string,
  value: string | undefined,
  fn: () => Promise<void>
): Promise<void> {
  const previous = Deno.env.get(key)
  if (value === undefined) {
    Deno.env.delete(key)
  } else {
    Deno.env.set(key, value)
  }
  return fn().finally(() => {
    if (previous === undefined) {
      Deno.env.delete(key)
    } else {
      Deno.env.set(key, previous)
    }
  })
}

function withMockFetch(
  mockFetch: typeof globalThis.fetch,
  fn: () => Promise<void>
): Promise<void> {
  const originalFetch = globalThis.fetch
  globalThis.fetch = mockFetch
  return fn().finally(() => {
    globalThis.fetch = originalFetch
  })
}

function jsonPhotoResponse(): Response {
  return new Response(JSON.stringify(dummyUnsplashPhoto), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

Deno.test('GET / returns health text', async () => {
  const app = createApp()
  const res = await app.request('/')

  assertEquals(res.status, 200)
  assertEquals(await res.text(), 'Hey there!')
})

Deno.test(
  'GET /api/daily-image returns 403 when x-extension-id header is missing or invalid',
  async () => {
    const app = createApp()

    const missingRes = await app.request('/api/daily-image')
    assertEquals(missingRes.status, 403)
    const missingBody = await missingRes.json()
    assertEquals(missingBody.message, 'Forbidden: Invalid extension ID')

    const invalidRes = await app.request('/api/daily-image', {
      headers: { 'x-extension-id': 'wrong-extension-id' },
    })
    assertEquals(invalidRes.status, 403)
    const invalidBody = await invalidRes.json()
    assertEquals(invalidBody.extension_id, 'wrong-extension-id')
  }
)

Deno.test(
  'GET /api/daily-image returns 500 when UNSPLASH_API_KEY is not configured',
  async () => {
    await withEnv('UNSPLASH_API_KEY', undefined, async () => {
      const app = createApp()
      const res = await app.request('/api/daily-image', {
        headers: { 'x-extension-id': EXTENSION_ID },
      })

      assertEquals(res.status, 500)
      const body = await res.json()
      assertEquals(typeof body.message, 'string')
    })
  }
)

Deno.test(
  'GET /api/daily-image returns upstream Unsplash photo JSON on happy path',
  async () => {
    let requestedUrl: URL | undefined

    await withEnv('UNSPLASH_API_KEY', 'dummy-secret-key', async () => {
      await withMockFetch(
        (input) => {
          requestedUrl = new URL(input.toString())
          return Promise.resolve(jsonPhotoResponse())
        },
        async () => {
          const app = createApp()
          const res = await app.request('/api/daily-image', {
            headers: { 'x-extension-id': EXTENSION_ID },
          })

          assertEquals(res.status, 200)
          assertEquals(
            res.headers.get('content-type')?.includes('application/json'),
            true
          )
          assertEquals(await res.json(), dummyUnsplashPhoto)
          assertExists(requestedUrl)
          assertEquals(
            `${requestedUrl.origin}${requestedUrl.pathname}`,
            UNSPLASH_URL
          )
          assertEquals(
            requestedUrl.searchParams.get('orientation'),
            'landscape'
          )
          assertEquals(
            requestedUrl.searchParams.get('client_id'),
            'dummy-secret-key'
          )
        }
      )
    })
  }
)

Deno.test(
  'GET /api/daily-image only forwards allowlisted Unsplash query parameters',
  async () => {
    let requestedUrl: URL | undefined

    await withEnv('UNSPLASH_API_KEY', 'dummy-secret-key', async () => {
      await withMockFetch(
        (input) => {
          requestedUrl = new URL(input.toString())
          return Promise.resolve(jsonPhotoResponse())
        },
        async () => {
          const app = createApp()
          const res = await app.request(
            '/api/daily-image?query=mountains&collections=123,456&topics=nature&username=alexexample&content_filter=high&featured=true&evil=dropme&count=10&client_id=attacker-key&orientation=portrait',
            {
              headers: { 'x-extension-id': EXTENSION_ID },
            }
          )

          assertEquals(res.status, 200)
          assertExists(requestedUrl)
          assertEquals(requestedUrl.searchParams.get('query'), 'mountains')
          assertEquals(requestedUrl.searchParams.get('collections'), '123,456')
          assertEquals(requestedUrl.searchParams.get('topics'), 'nature')
          assertEquals(requestedUrl.searchParams.get('username'), 'alexexample')
          assertEquals(requestedUrl.searchParams.get('content_filter'), 'high')
          assertEquals(requestedUrl.searchParams.get('featured'), 'true')
          assertEquals(requestedUrl.searchParams.get('evil'), null)
          assertEquals(requestedUrl.searchParams.get('count'), null)
          assertEquals(
            requestedUrl.searchParams.get('orientation'),
            'landscape'
          )
          assertEquals(
            requestedUrl.searchParams.get('client_id'),
            'dummy-secret-key'
          )
        }
      )
    })
  }
)

Deno.test(
  'GET /api/daily-image returns 502 when upstream Unsplash responds with non-OK status',
  async () => {
    await withEnv('UNSPLASH_API_KEY', 'dummy-secret-key', async () => {
      await withMockFetch(
        () =>
          Promise.resolve(new Response('Rate Limit Exceeded', { status: 429 })),
        async () => {
          const app = createApp()
          const res = await app.request('/api/daily-image', {
            headers: { 'x-extension-id': EXTENSION_ID },
          })

          assertEquals(res.status, 502)
          const body = await res.json()
          assertEquals(typeof body.message, 'string')
        }
      )
    })
  }
)

Deno.test(
  'GET /api/daily-image returns 502 when fetching from upstream Unsplash throws',
  async () => {
    await withEnv('UNSPLASH_API_KEY', 'dummy-secret-key', async () => {
      await withMockFetch(
        () => Promise.reject(new Error('network connection reset')),
        async () => {
          const app = createApp()
          const res = await app.request('/api/daily-image', {
            headers: { 'x-extension-id': EXTENSION_ID },
          })

          assertEquals(res.status, 502)
          const body = await res.json()
          assertEquals(body.message, 'Bad Gateway')
        }
      )
    })
  }
)

Deno.test(
  'GET /api/daily-image redacts UNSPLASH_API_KEY from logs and error responses',
  async () => {
    const secretKey = 'super-secret-unsplash-key'
    const capturedLogs: string[] = []
    const capturedErrors: string[] = []
    const originalLog = console.log
    const originalError = console.error

    console.log = (...args: unknown[]) => {
      capturedLogs.push(args.map(String).join(' '))
    }
    console.error = (...args: unknown[]) => {
      capturedErrors.push(args.map(String).join(' '))
    }

    try {
      await withEnv('UNSPLASH_API_KEY', secretKey, async () => {
        // Happy path log check
        await withMockFetch(
          () => Promise.resolve(jsonPhotoResponse()),
          async () => {
            const app = createApp()
            const res = await app.request('/api/daily-image?query=forest', {
              headers: { 'x-extension-id': EXTENSION_ID },
            })
            assertEquals(res.status, 200)
          }
        )

        // Error path log & response check (even when fetch error includes URL)
        await withMockFetch(
          (input) =>
            Promise.reject(new Error(`Request failed for ${input.toString()}`)),
          async () => {
            const app = createApp()
            const res = await app.request('/api/daily-image?query=forest', {
              headers: { 'x-extension-id': EXTENSION_ID },
            })
            assertEquals(res.status, 502)
            const responseText = await res.text()
            assertEquals(responseText.includes(secretKey), false)
          }
        )
      })

      assertEquals(capturedLogs.length > 0, true)
      assertEquals(capturedErrors.length > 0, true)
      for (const line of [...capturedLogs, ...capturedErrors]) {
        assertEquals(line.includes(secretKey), false)
      }
    } finally {
      console.log = originalLog
      console.error = originalError
    }
  }
)
