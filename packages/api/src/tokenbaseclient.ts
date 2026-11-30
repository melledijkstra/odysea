import type { AuthClient } from '@melledijkstra/auth'
import { BaseClient } from './baseclient'

export type TokenProvider =
  string | (() => string | undefined | Promise<string | undefined>)

export type AuthOrToken = AuthClient | TokenProvider

export function resolveTokenProvider(authOrToken: AuthOrToken): TokenProvider {
  if (typeof authOrToken === 'string' || typeof authOrToken === 'function') {
    return authOrToken
  }
  return () => authOrToken.getAuthToken()
}

export abstract class TokenBaseClient extends BaseClient {
  protected token: TokenProvider

  constructor(baseUrl: string, token: AuthOrToken) {
    super(baseUrl)

    this.token = resolveTokenProvider(token)
  }

  async _getHeaders(): Promise<HeadersInit> {
    const token =
      typeof this.token === 'function' ? await this.token() : this.token
    const baseHeaders = await super._getHeaders()

    if (!token) {
      throw new Error('Authentication token is missing or undefined.')
    }

    return {
      ...baseHeaders,
      Authorization: `Bearer ${token}`,
    }
  }

  getAccessToken() {
    return this.token
  }

  setAccessToken(token: AuthOrToken) {
    this.token = resolveTokenProvider(token)
  }
}
