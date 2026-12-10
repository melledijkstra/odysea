import type { Context } from 'hono'
import {
  ALLOWED_QUERY_PARAMS,
  EXTENSION_ID,
  UNSPLASH_URL,
} from '../constants.ts'
import type { Env } from '../types.ts'

const REDACTED_TOKEN = 'REDACTED'

function redactSecret(value: string, secret: string): string {
  const encodedSecret = encodeURIComponent(secret)
  const formEncodedSecret = new URLSearchParams([['k', secret]])
    .toString()
    .slice(2)
  return value
    .replaceAll(secret, REDACTED_TOKEN)
    .replaceAll(encodedSecret, REDACTED_TOKEN)
    .replaceAll(formEncodedSecret, REDACTED_TOKEN)
}

function createRedactedUrl(url: URL): string {
  const safeUrl = new URL(url)
  if (safeUrl.searchParams.has('client_id')) {
    safeUrl.searchParams.set('client_id', REDACTED_TOKEN)
  }
  return safeUrl.toString()
}

export async function dailyImageHandler(
  context: Context<{ Bindings: Env }>
): Promise<Response> {
  const extensionId = context.req.header('x-extension-id') ?? ''

  if (extensionId !== EXTENSION_ID) {
    return context.json(
      {
        message: 'Forbidden: Invalid extension ID',
        extension_id: extensionId,
      },
      403
    )
  }

  const unsplashApiKey = context.env?.UNSPLASH_API_KEY
  if (!unsplashApiKey) {
    return context.json(
      {
        message: 'Internal Server Error: API key not configured',
      },
      500
    )
  }

  const url = new URL(context.req.url)
  const unsplashUrl = new URL(UNSPLASH_URL)
  for (const param of ALLOWED_QUERY_PARAMS) {
    const value = url.searchParams.get(param)
    if (value !== null) {
      unsplashUrl.searchParams.set(param, value)
    }
  }
  unsplashUrl.searchParams.set('orientation', 'landscape')
  unsplashUrl.searchParams.set('client_id', unsplashApiKey)

  const redactedUrl = createRedactedUrl(unsplashUrl)

  try {
    console.log('Fetching image from:', redactedUrl)
    const response = await fetch(unsplashUrl)
    if (!response.ok) {
      return context.json(
        {
          message: 'Failed to fetch image from provider',
          status: response.status,
        },
        502
      )
    }
    const data = await response.json()
    return context.json(data)
  } catch (err) {
    const sanitizedError = redactSecret(String(err), unsplashApiKey)
    console.error('Error fetching image:', sanitizedError, redactedUrl)
    return context.json({ message: 'Bad Gateway' }, 502)
  }
}
