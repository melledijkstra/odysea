import type { IStorage } from '@melledijkstra/storage'
import type { TaskProviderId } from './types'

export type TaskCacheOptions = {
  storage: IStorage
  /** How long provider reads stay cached, in milliseconds */
  ttlMs: number
  /** Namespace for cache keys, so the storage can be shared. Defaults to `domain:tasks:` */
  keyPrefix?: string
}

const DEFAULT_KEY_PREFIX = 'domain:tasks:'

/**
 * Optional TTL cache for raw provider reads, keyed per provider so a write
 * only invalidates the provider it touched. A no-op when no options are given.
 * Failed reads are never cached.
 */
export class ProviderReadCache {
  private readonly keyPrefix: string

  constructor(private readonly options?: TaskCacheOptions) {
    this.keyPrefix = options?.keyPrefix ?? DEFAULT_KEY_PREFIX
  }

  async read<T>(
    provider: TaskProviderId,
    key: string,
    load: () => Promise<T>
  ): Promise<T> {
    if (!this.options) {
      return load()
    }
    const { storage, ttlMs } = this.options
    const cacheKey = `${this.providerPrefix(provider)}${key}`
    const cached = await storage.get<T>(cacheKey)
    if (cached !== undefined) {
      return cached
    }
    const value = await load()
    await storage.set(cacheKey, value, ttlMs)
    return value
  }

  /** Drops cached reads of one provider, or of every provider when omitted */
  async invalidate(provider?: TaskProviderId): Promise<void> {
    if (!this.options) {
      return
    }
    const { storage } = this.options
    const prefix =
      provider === undefined ? this.keyPrefix : this.providerPrefix(provider)
    const keys = await storage.keys()
    await Promise.all(
      keys
        .filter((key) => key.startsWith(prefix))
        .map((key) => storage.delete(key))
    )
  }

  /** Provider ids cannot contain `:`, so this prefix never matches another provider */
  private providerPrefix(provider: TaskProviderId): string {
    return `${this.keyPrefix}${provider}:`
  }
}
