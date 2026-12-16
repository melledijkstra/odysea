import type { IStorage } from '@melledijkstra/storage'
import type {
  Task,
  TaskCollection,
  TaskManagerCacheOptions,
  TaskProviderId,
  TaskProviderQuery,
} from './types'

const DEFAULT_KEY_PREFIX = 'odysea:domain:tasks'

export class TaskCache {
  private readonly storage: IStorage
  private readonly ttlMs: number
  private readonly prefix: string

  constructor(options: TaskManagerCacheOptions) {
    this.storage = options.storage
    this.ttlMs = options.ttlMs
    this.prefix = options.keyPrefix ?? DEFAULT_KEY_PREFIX
  }

  private get enabled(): boolean {
    return this.ttlMs > 0
  }

  private collectionsKey(providerId: TaskProviderId): string {
    return `${this.prefix}:collections:${providerId}`
  }

  private tasksKeyPrefix(providerId: TaskProviderId): string {
    return `${this.prefix}:tasks:${providerId}:`
  }

  private tasksKey(
    providerId: TaskProviderId,
    query: TaskProviderQuery
  ): string {
    const scope = query.collectionExternalId ?? '*'
    const completedFlag = query.includeCompleted ? 'all' : 'open'
    return `${this.tasksKeyPrefix(providerId)}${scope}:${completedFlag}`
  }

  async getCollections(
    providerId: TaskProviderId
  ): Promise<TaskCollection[] | undefined> {
    if (!this.enabled) {
      return undefined
    }
    return this.storage.get<TaskCollection[]>(this.collectionsKey(providerId))
  }

  async setCollections(
    providerId: TaskProviderId,
    collections: TaskCollection[]
  ): Promise<void> {
    if (!this.enabled) {
      return
    }
    await this.storage.set(
      this.collectionsKey(providerId),
      collections,
      this.ttlMs
    )
  }

  async getTasks(
    providerId: TaskProviderId,
    query: TaskProviderQuery
  ): Promise<Task[] | undefined> {
    if (!this.enabled) {
      return undefined
    }
    return this.storage.get<Task[]>(this.tasksKey(providerId, query))
  }

  async setTasks(
    providerId: TaskProviderId,
    query: TaskProviderQuery,
    tasks: Task[]
  ): Promise<void> {
    if (!this.enabled) {
      return
    }
    await this.storage.set(this.tasksKey(providerId, query), tasks, this.ttlMs)
  }

  async invalidateCollections(providerId: TaskProviderId): Promise<void> {
    await this.storage.delete(this.collectionsKey(providerId))
  }

  async invalidateTasks(providerId: TaskProviderId): Promise<void> {
    await this.deleteByPrefix(this.tasksKeyPrefix(providerId))
  }

  async invalidateProvider(providerId: TaskProviderId): Promise<void> {
    await Promise.all([
      this.invalidateCollections(providerId),
      this.invalidateTasks(providerId),
    ])
  }

  async invalidateAll(): Promise<void> {
    await this.deleteByPrefix(`${this.prefix}:`)
  }

  private async deleteByPrefix(keyPrefix: string): Promise<void> {
    const keys = await this.storage.keys()
    const matching = keys.filter((key) => key.startsWith(keyPrefix))
    await Promise.all(matching.map((key) => this.storage.delete(key)))
  }
}
