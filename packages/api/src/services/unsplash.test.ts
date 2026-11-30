import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import {
  DAILY_IMAGE_ENDPOINT,
  EXTENSION_ID_HEADER,
  UnsplashClient,
} from './unsplash'
import type { UnsplashResponse } from '../definitions/unsplash'
import { createMockResponse } from '../test-utils'

describe('UnsplashClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('exports proxy contract constants', () => {
    expect(DAILY_IMAGE_ENDPOINT).toBe('/api/daily-image')
    expect(EXTENSION_ID_HEADER).toBe('X-Extension-ID')
  })

  it('should initialize with config', () => {
    const client = new UnsplashClient({
      host: 'http://localhost:3000',
      query: 'nature',
      collections: ['123', '456'],
      extensionId: 'ext-abc',
      headers: { 'X-Custom': 'value' },
    })
    expect(client.getConfig().host).toBe('http://localhost:3000')
    expect(client.getConfig().query).toBe('nature')
    expect(client.getConfig().collections).toEqual(['123', '456'])
    expect(client.getConfig().extensionId).toBe('ext-abc')
  })

  describe('setHost', () => {
    it('updates host when valid', () => {
      const client = new UnsplashClient({ host: 'http://localhost:3000' })
      client.setHost('https://proxy.example.com')
      expect(client.getConfig().host).toBe('https://proxy.example.com')
    })

    it('throws when host is empty or whitespace', () => {
      const client = new UnsplashClient({ host: 'http://localhost:3000' })
      expect(() => client.setHost('')).toThrow(
        'Serverless host domain cannot be empty'
      )
      expect(() => client.setHost('   ')).toThrow(
        'Serverless host domain cannot be empty'
      )
    })
  })

  describe('getQueryParameters', () => {
    it('should return empty URLSearchParams when query and collections are not provided', () => {
      const client = new UnsplashClient({ host: 'http://localhost' })
      const params = client.getQueryParameters()
      expect(params.toString()).toBe('')
    })

    it('should include query if provided', () => {
      const client = new UnsplashClient({
        host: 'http://localhost',
        query: 'nature',
      })
      const params = client.getQueryParameters()
      expect(params.get('query')).toBe('nature')
      expect(params.get('collections')).toBeNull()
    })

    it('should include collections joined by comma if provided', () => {
      const client = new UnsplashClient({
        host: 'http://localhost',
        collections: ['col1', 'col2', 'col3'],
      })
      const params = client.getQueryParameters()
      expect(params.get('query')).toBeNull()
      expect(params.get('collections')).toBe('col1,col2,col3')
    })

    it('should include both query and collections', () => {
      const client = new UnsplashClient({
        host: 'http://localhost',
        query: 'space',
        collections: ['999'],
      })
      const params = client.getQueryParameters()
      expect(params.get('query')).toBe('space')
      expect(params.get('collections')).toBe('999')
    })
  })

  describe('getHeaders', () => {
    it('defaults Content-Type to application/json', () => {
      const client = new UnsplashClient({ host: 'http://localhost' })
      const headers = client.getHeaders()
      expect(headers.get('Content-Type')).toBe('application/json')
      expect(headers.get(EXTENSION_ID_HEADER)).toBeNull()
    })

    it('includes X-Extension-ID when extensionId is configured', () => {
      const client = new UnsplashClient({
        host: 'http://localhost',
        extensionId: 'chrome-ext-123',
      })
      const headers = client.getHeaders()
      expect(headers.get(EXTENSION_ID_HEADER)).toBe('chrome-ext-123')
    })

    it('merges custom headers while preserving custom Content-Type', () => {
      const client = new UnsplashClient({
        host: 'http://localhost',
        extensionId: 'chrome-ext-123',
        headers: {
          'Content-Type': 'application/vnd.custom+json',
          'X-Trace-Id': 'trace-1',
        },
      })
      const headers = client.getHeaders()
      expect(headers.get('Content-Type')).toBe('application/vnd.custom+json')
      expect(headers.get('X-Trace-Id')).toBe('trace-1')
      expect(headers.get(EXTENSION_ID_HEADER)).toBe('chrome-ext-123')
    })
  })

  describe('fetchUnsplashImage', () => {
    it('fetches daily image with query params and headers', async () => {
      const mockImage = {
        id: 'img-1',
        urls: { full: 'https://images.unsplash.com/full.jpg' },
      } as unknown as UnsplashResponse
      fetchSpy.mockResolvedValue(createMockResponse({ data: mockImage }))

      const client = new UnsplashClient({
        host: 'https://proxy.example.com',
        query: 'mountains',
        collections: ['10', '20'],
        extensionId: 'ext-42',
        headers: { 'X-Client': 'example-client' },
      })

      const result = await client.fetchUnsplashImage()
      expect(result).toEqual(mockImage)
      expect(fetchSpy).toHaveBeenCalledTimes(1)

      const [calledUrl, calledInit] = fetchSpy.mock.calls[0]!
      expect(String(calledUrl)).toBe(
        `https://proxy.example.com${DAILY_IMAGE_ENDPOINT}?query=mountains&collections=10%2C20`
      )
      const sentHeaders = new Headers((calledInit as RequestInit).headers)
      expect(sentHeaders.get(EXTENSION_ID_HEADER)).toBe('ext-42')
      expect(sentHeaders.get('X-Client')).toBe('example-client')
      expect(sentHeaders.get('Content-Type')).toBe('application/json')
    })

    it('throws an error on non-OK HTTP status', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
        })
      )

      const client = new UnsplashClient({ host: 'https://proxy.example.com' })
      await expect(client.fetchUnsplashImage()).rejects.toThrow(
        'Failed to fetch Unsplash image: 503 Service Unavailable'
      )
    })
  })
})
