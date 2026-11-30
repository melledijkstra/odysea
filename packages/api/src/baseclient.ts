import { Logger } from '@melledijkstra/toolbox'

export abstract class BaseClient {
  private readonly BASE_URL: string
  protected logger: Logger

  constructor(baseUrl: string) {
    if (!baseUrl) {
      throw new Error('BaseClient needs to be instantiated with a base URL')
    }

    this.BASE_URL = baseUrl
    this.logger = new Logger(this.constructor.name)
  }

  async _getHeaders(): Promise<HeadersInit> {
    return {
      accept: 'application/json',
    }
  }

  async request<T>(
    endpoint: string,
    config?: RequestInit,
    queryParams?: URLSearchParams
  ): Promise<T | undefined> {
    const url = new URL(`${this.BASE_URL}${endpoint}`)

    if (queryParams) {
      url.search = queryParams.toString()
    }

    const headers = await this._getHeaders()

    const response = await fetch(url.toString(), {
      ...config,
      headers: {
        ...headers,
        ...config?.headers,
      },
    })

    if (
      response.ok &&
      response.status !== 204 &&
      response.headers.get('content-type')?.includes('application/json')
    ) {
      return (await response.json()) as T
    }
  }

  async safeRequest<T>(
    endpoint: string,
    config?: RequestInit,
    queryParams?: URLSearchParams
  ): Promise<T | undefined> {
    try {
      const response = await this.request<T>(endpoint, config, queryParams)
      return response ?? undefined
    } catch (error) {
      this.logger.error(`Error requesting ${endpoint}`, error)
      return undefined
    }
  }

  getBaseUrl() {
    return this.BASE_URL
  }
}
