import { isRecord } from '@melledijkstra/toolbox'
import { BaseClient } from '../baseclient'
import type {
  CreateFocusSessionInput,
  FocusSession,
  UpdateFocusSessionInput,
} from '../schemas'

export interface OdyseaServerErrorOptions {
  status: number
  statusText: string
  message: string
  details?: unknown
}

export class OdyseaServerError extends Error {
  readonly status: number
  readonly statusText: string
  readonly details?: unknown

  constructor(options: OdyseaServerErrorOptions) {
    super(options.message)
    this.name = 'OdyseaServerError'
    this.status = options.status
    this.statusText = options.statusText
    this.details = options.details
  }
}

export interface FocusSessionsResource {
  list: () => Promise<FocusSession[]>
  get: (id: number) => Promise<FocusSession>
  create: (input: CreateFocusSessionInput) => Promise<FocusSession>
  update: (id: number, input: UpdateFocusSessionInput) => Promise<FocusSession>
  delete: (id: number) => Promise<void>
}

export class OdyseaServerClient extends BaseClient {
  readonly focusSessions: FocusSessionsResource

  constructor(baseUrl: string) {
    super(baseUrl.replace(/\/+$/, ''))

    this.focusSessions = {
      list: () => this.requestJson<FocusSession[]>('/focus-sessions'),
      get: (id) => this.requestJson<FocusSession>(`/focus-sessions/${id}`),
      create: (input) =>
        this.requestJson<FocusSession>('/focus-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        }),
      update: (id, input) =>
        this.requestJson<FocusSession>(`/focus-sessions/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        }),
      delete: (id) =>
        this.requestVoid(`/focus-sessions/${id}`, {
          method: 'DELETE',
        }),
    }
  }

  private async execute(
    endpoint: string,
    config?: RequestInit
  ): Promise<Response> {
    const url = new URL(`${this.getBaseUrl()}${endpoint}`)
    const headers = await this._getHeaders()
    const response = await fetch(url.toString(), {
      ...config,
      headers: {
        ...headers,
        ...config?.headers,
      },
    })

    if (!response.ok) {
      throw await this.buildError(response)
    }

    return response
  }

  private async requestJson<T>(
    endpoint: string,
    config?: RequestInit
  ): Promise<T> {
    const response = await this.execute(endpoint, config)
    return (await response.json()) as T
  }

  private async requestVoid(
    endpoint: string,
    config?: RequestInit
  ): Promise<void> {
    await this.execute(endpoint, config)
  }

  private async buildError(response: Response): Promise<OdyseaServerError> {
    const fallbackMessage =
      `Request failed with status ${response.status} ${response.statusText}`.trim()
    const contentType = response.headers.get('content-type') ?? ''

    if (contentType.includes('application/json')) {
      try {
        const body: unknown = await response.json()
        if (isRecord(body)) {
          const message =
            typeof body.error === 'string' && body.error.length > 0
              ? body.error
              : fallbackMessage
          return new OdyseaServerError({
            status: response.status,
            statusText: response.statusText,
            message,
            details: body.details,
          })
        }
      } catch {
        // Fall through to default error message when JSON body is unreadable
      }
    }

    return new OdyseaServerError({
      status: response.status,
      statusText: response.statusText,
      message: fallbackMessage,
    })
  }
}
