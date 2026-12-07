import {
  AuthClient,
  GoogleAuthClient,
  GithubAuthClient,
  SpotifyAuthClient,
  GoogleHealthAuthClient,
  OAUTH_PROVIDERS,
  GOOGLE_SCOPES,
  GITHUB_SCOPES,
  SPOTIFY_SCOPES,
  type OAuthProvider,
} from '@melledijkstra/auth'
import browser, { type Storage } from 'webextension-polyfill'
import { extensionAuth } from '@melledijkstra/extension'
import { settings, settingsStore } from '@/settings/index.svelte'
import { Logger } from '@/logger'

export { OAUTH_PROVIDERS, type OAuthProvider }

const logger = new Logger('AuthState')

export interface ProviderState {
  isAuthenticated: boolean
  scopes: string[]
}

export class AuthState {
  isInitialized = $state(false)
  providers = $state<Record<OAuthProvider, ProviderState>>({
    google: { isAuthenticated: false, scopes: [] },
    spotify: { isAuthenticated: false, scopes: [] },
    github: { isAuthenticated: false, scopes: [] },
    'google-health': { isAuthenticated: false, scopes: [] },
  })
  private _clients?: Record<OAuthProvider, AuthClient>
  private storageListenerBound = false

  get clients(): Record<OAuthProvider, AuthClient> {
    if (!this._clients) {
      return this.setupClients()
    }
    return this._clients
  }

  refreshClients() {
    return this.setupClients()
  }

  private setupClients() {
    logger.debug('Setting up auth clients')
    this._clients = {
      google: new GoogleAuthClient(
        {
          clientId: settingsStore.apiKeys.google_client_id ?? '',
          clientSecret: settingsStore.apiKeys.google_client_secret,
          initialScope: [
            GOOGLE_SCOPES.PROFILE,
            GOOGLE_SCOPES.EMAIL,
            GOOGLE_SCOPES.OPENID,
            GOOGLE_SCOPES.USERINFO_PROFILE,
          ],
          extraParams: {
            include_granted_scopes: 'true',
            enable_granular_consent: 'true',
          },
          // Google's /revoke endpoint revokes grants at the Cloud project / OAuth
          // consent screen level, so revoking here would also invalidate google-health
          // when both clients belong to the same Google Cloud project.
          skipServerRevoke: true,
        },
        extensionAuth({ redirectPath: 'google' })
      ),
      github: new GithubAuthClient(
        {
          clientId: settingsStore.apiKeys.github_client_id ?? '',
          clientSecret: settingsStore.apiKeys.github_client_secret,
          initialScope: [GITHUB_SCOPES.REPO],
        },
        extensionAuth()
      ),
      spotify: new SpotifyAuthClient(
        {
          clientId: settingsStore.apiKeys.spotify ?? '',
          initialScope: [
            SPOTIFY_SCOPES.STREAMING,
            SPOTIFY_SCOPES.APP_REMOTE_CONTROL,
            SPOTIFY_SCOPES.USER_READ_PLAYBACK_STATE,
            SPOTIFY_SCOPES.USER_MODIFY_PLAYBACK_STATE,
            SPOTIFY_SCOPES.PLAYLIST_READ_PRIVATE,
            SPOTIFY_SCOPES.PLAYLIST_READ_COLLABORATIVE,
          ],
        },
        extensionAuth()
      ),
      'google-health': new GoogleHealthAuthClient(
        {
          clientId: settingsStore.apiKeys.google_health_client_id ?? '',
          clientSecret: settingsStore.apiKeys.google_health_client_secret,
          initialScope: [GOOGLE_SCOPES.HEALTH_SLEEP_READONLY],
          extraParams: {
            include_granted_scopes: 'false',
          },
          // Keep revocation local-only to avoid invalidating the main Google client
          // when both OAuth clients share the same Google Cloud project.
          skipServerRevoke: true,
        },
        extensionAuth({ redirectPath: 'google-health' })
      ),
    }
    return this._clients
  }

  async initialize() {
    if (!settingsStore.loaded) {
      await settings.initialize()
    }

    this.setupClients()

    if (this.isInitialized) return

    this.setupStorageListener()
    await Promise.all(
      Object.values(this.clients).map(async (client) => {
        const isAuthenticated = await client.isAuthenticated()
        const grantedScopes = await client.getGrantedScopes()
        this.update(
          client.name as OAuthProvider,
          isAuthenticated,
          grantedScopes
        )
      })
    )
    this.isInitialized = true
  }

  private setupStorageListener() {
    if (this.storageListenerBound) return
    browser.storage.local.onChanged.addListener(this.handleStorageChange)
    this.storageListenerBound = true
  }

  private readonly handleStorageChange = async (
    changes: Storage.StorageAreaOnChangedChangesType
  ) => {
    for (const client of Object.values(this.clients)) {
      const provider = client.name as OAuthProvider
      const storageKey = client.storageKey
      if (changes[storageKey]) {
        const hasToken = !!changes[storageKey].newValue
        const isAuthenticated = hasToken && (await client.isAuthenticated())
        const scopes = isAuthenticated ? await client.getGrantedScopes() : []
        this.update(provider, isAuthenticated, scopes)
      }
    }
  }

  update(provider: OAuthProvider, isAuthenticated: boolean, scopes: string[]) {
    this.providers[provider].isAuthenticated = isAuthenticated
    this.providers[provider].scopes = scopes
  }

  deauthenticated(provider: OAuthProvider) {
    this.providers[provider].isAuthenticated = false
    this.providers[provider].scopes = []
  }

  hasScopes(provider: OAuthProvider, scopes: string[]) {
    return (
      this.providers[provider].isAuthenticated &&
      scopes.every((scope) => this.providers[provider].scopes.includes(scope))
    )
  }

  getGrantedScopes(provider: OAuthProvider) {
    return this.providers[provider].scopes
  }

  destroy() {
    if (this.storageListenerBound) {
      browser.storage.local.onChanged.removeListener(this.handleStorageChange)
      this.storageListenerBound = false
    }
  }
}

export const authState = new AuthState()
