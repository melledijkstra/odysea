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
import { BaseClient } from './baseclient'
import { ApiKeyBaseClient } from './keybaseclient'
import { TokenBaseClient, resolveTokenProvider } from './tokenbaseclient'
import { createMockResponse } from './test-utils'

class TestClient extends BaseClient {
  constructor(baseUrl: string) {
    super(baseUrl)
  }
}

class TestApiKeyClient extends ApiKeyBaseClient {
  protected urlQueryKeyName = 'appid'
}

class TestTokenClient extends TokenBaseClient {}

describe('BaseClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should instantiate with a base URL', () => {
    const client = new TestClient('https://api.example.com')
    expect(client.getBaseUrl()).toBe('https://api.example.com')
  })

  it('should throw if instantiated without a base URL', () => {
    expect(() => new TestClient('')).toThrow(
      'BaseClient needs to be instantiated with a base URL'
    )
  })

  describe('request', () => {
    it('should make a request to the correct URL', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(createMockResponse({ data: { data: 'test' } }))

      await client.request('/test')
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            accept: 'application/json',
          }),
        })
      )
    })

    it('should handle query parameters', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(createMockResponse())

      const params = new URLSearchParams({ foo: 'bar' })
      await client.request('/test', undefined, params)
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/test?foo=bar',
        expect.anything()
      )
    })

    it('should return JSON data if response is ok and json', async () => {
      const client = new TestClient('https://api.example.com')
      const mockData = { data: 'test' }
      fetchSpy.mockResolvedValue(createMockResponse({ data: mockData }))

      const result = await client.request('/test')
      expect(result).toEqual(mockData)
    })

    it('should throw if response is not ok', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(
        createMockResponse({ ok: false, status: 404, statusText: 'Not Found' })
      )

      await expect(client.request('/test')).rejects.toThrow(
        'TestClient request failed (404): Not Found'
      )
    })

    it('should return undefined if status is 204', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(createMockResponse({ status: 204 }))

      const result = await client.request('/test')
      expect(result).toBeUndefined()
    })

    it('should return undefined if content type is not json', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(
        createMockResponse({
          headers: new Headers({ 'content-type': 'text/plain' }),
        })
      )

      const result = await client.request('/test')
      expect(result).toBeUndefined()
    })

    it('should merge custom headers', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(createMockResponse())

      await client.request('/test', {
        headers: {
          Authorization: 'Bearer token',
        },
      })
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            accept: 'application/json',
            Authorization: 'Bearer token',
          }),
        })
      )
    })
  })

  describe('safeRequest', () => {
    it('should return parsed response on success', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockResolvedValue(createMockResponse({ data: { ok: true } }))

      const result = await client.safeRequest<{ ok: boolean }>('/test')
      expect(result).toEqual({ ok: true })
    })

    it('should return undefined and not throw when fetch rejects', async () => {
      const client = new TestClient('https://api.example.com')
      fetchSpy.mockRejectedValue(new Error('Network down'))

      const result = await client.safeRequest('/test')
      expect(result).toBeUndefined()
    })
  })
})

describe('ApiKeyBaseClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should append the API key query parameter to requests', async () => {
    const client = new TestApiKeyClient('https://api.example.com', 'secret-key')
    fetchSpy.mockResolvedValue(createMockResponse({ data: { ok: true } }))

    await client.request('/items?limit=10')
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.com/items?limit=10&appid=secret-key',
      expect.anything()
    )
  })

  it('should support dynamic API key provider functions', async () => {
    const client = new TestApiKeyClient(
      'https://api.example.com',
      () => 'dynamic-key'
    )
    fetchSpy.mockResolvedValue(createMockResponse())

    await client.request('/items')
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.com/items?appid=dynamic-key',
      expect.anything()
    )
  })

  it('should throw when API key is missing', async () => {
    const client = new TestApiKeyClient('https://api.example.com', undefined)
    await expect(client.request('/items')).rejects.toThrow(
      'ApiKeyBaseClient needs to be instantiated with a valid API key.'
    )
  })
})

describe('TokenBaseClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should attach Bearer token from a static string', async () => {
    const client = new TestTokenClient('https://api.example.com', 'static-tok')
    fetchSpy.mockResolvedValue(createMockResponse())

    await client.request('/me')
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.com/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer static-tok',
        }),
      })
    )
  })

  it('should attach Bearer token from an async provider function', async () => {
    const client = new TestTokenClient('https://api.example.com', async () => {
      return 'async-tok'
    })
    fetchSpy.mockResolvedValue(createMockResponse())

    await client.request('/me')
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.com/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer async-tok',
        }),
      })
    )
  })

  it('should attach Bearer token from an AuthClient instance', async () => {
    const mockAuth = {
      getAuthToken: vi.fn().mockResolvedValue('auth-client-tok'),
    } as unknown as AuthClient
    const client = new TestTokenClient('https://api.example.com', mockAuth)
    fetchSpy.mockResolvedValue(createMockResponse())

    await client.request('/me')
    expect(mockAuth.getAuthToken).toHaveBeenCalled()
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.com/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer auth-client-tok',
        }),
      })
    )
  })

  it('should throw when token resolves to undefined', async () => {
    const client = new TestTokenClient('https://api.example.com', () => {
      return undefined
    })

    await expect(client.request('/me')).rejects.toThrow(
      'Authentication token is missing or undefined.'
    )
  })

  it('should resolve token providers via resolveTokenProvider', async () => {
    expect(resolveTokenProvider('raw-token')).toBe('raw-token')
    const fn = () => 'fn-token'
    expect(resolveTokenProvider(fn)).toBe(fn)
    const mockAuth = {
      getAuthToken: vi.fn().mockResolvedValue('client-token'),
    } as unknown as AuthClient
    const resolved = resolveTokenProvider(mockAuth)
    expect(typeof resolved).toBe('function')
    if (typeof resolved === 'function') {
      expect(await resolved()).toBe('client-token')
    }
  })
})
