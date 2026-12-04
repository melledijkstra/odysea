import type { OAuthProvider } from '@melledijkstra/auth'
import { WebLocalStorage } from '@melledijkstra/storage'
import { repeatEvery } from '@melledijkstra/toolbox'
import { untrack } from 'svelte'
import { authState } from '@/oauth2/auth.state.svelte'
import { Logger } from '@/logger'
import { Tracker } from './tracker.svelte'

export interface AuthenticatedPollingConfig {
  id: string
  name: string
  pinned?: boolean
  icon?: string
  provider: OAuthProvider
  scopes: string[]
  cacheKey: string
  cacheTtlMs: number
  pollIntervalMs: number
}

export abstract class AuthenticatedPollingTracker<T> extends Tracker {
  data = $state<T | undefined>(undefined)

  protected readonly provider: OAuthProvider
  protected readonly scopes: string[]
  protected readonly cacheKey: string
  protected readonly cacheTtlMs: number
  protected readonly pollIntervalMs: number

  private readonly logger: Logger
  private readonly cache = new WebLocalStorage()
  private cancelUpdater?: () => void
  private effectCleanup?: () => void

  constructor(config: AuthenticatedPollingConfig) {
    super(config.id, config.pinned, config.name)
    this.icon = config.icon
    this.provider = config.provider
    this.scopes = config.scopes
    this.cacheKey = config.cacheKey
    this.cacheTtlMs = config.cacheTtlMs
    this.pollIntervalMs = config.pollIntervalMs
    this.logger = new Logger(`Tracker:${config.id}`)
  }

  protected abstract fetchRemote(): Promise<T | undefined>

  get authenticated(): boolean {
    return authState.hasScopes(this.provider, this.scopes)
  }

  override get needsAuth(): boolean {
    return !this.authenticated
  }

  protected init(): void {
    this.destroy()

    this.effectCleanup = $effect.root(() => {
      $effect(() => {
        if (this.authenticated) {
          untrack(() => {
            this.fetchData().catch((error) => {
              this.logger.error('Error fetching tracker data:', error)
            })
          })
        } else {
          this.data = undefined
        }
      })
    })

    this.cancelUpdater = repeatEvery(() => {
      if (this.authenticated) {
        this.fetchData().catch((error) => {
          this.logger.error('Error fetching tracker data:', error)
        })
      }
    }, this.pollIntervalMs)
  }

  override destroy(): void {
    this.effectCleanup?.()
    this.effectCleanup = undefined
    this.cancelUpdater?.()
    this.cancelUpdater = undefined
  }

  override async authenticate(): Promise<void> {
    const tokenData = await authState.clients[this.provider].getAuthToken(
      true,
      this.scopes
    )
    if (tokenData && this.authenticated) {
      await this.fetchData()
    }
  }

  async fetchData(): Promise<void> {
    const cached = await this.cache.get<T>(this.cacheKey)
    if (cached !== undefined && cached !== null) {
      this.data = cached
      return
    }

    try {
      this.data = await this.fetchRemote()
      if (this.data !== undefined) {
        await this.cache.set(this.cacheKey, this.data, this.cacheTtlMs)
      }
    } catch (error) {
      this.logger.error('Error fetching tracker data:', error)
    }
  }
}
