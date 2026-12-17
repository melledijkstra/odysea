import { getErrorMessage } from '@melledijkstra/toolbox'
import { ProviderReadCache, type TaskCacheOptions } from './cache'
import {
  TaskCapabilityError,
  TaskDomainError,
  TaskNotFoundError,
  TaskProviderError,
  TaskValidationError,
} from './errors'
import { compareTasks, matchesFilter, needsCompletedTasks } from './query'
import { parseScopedId } from './scoped-id'
import type {
  CreateCollectionInput,
  CreateTaskInput,
  ProviderCreateTaskInput,
  ProviderTaskQuery,
  Task,
  TaskCollection,
  TaskProvider,
  TaskProviderCapabilities,
  TaskProviderId,
  TaskQueryFilter,
  UpdateCollectionInput,
  UpdateTaskInput,
} from './types'
import {
  assertCollectionsCrudSupported,
  assertTaskFieldsSupported,
  assertTitle,
} from './validation'

export type ProviderFailure = {
  provider: TaskProviderId
  error: TaskDomainError
}

/**
 * Result of a cross-provider read. Failing (e.g. unauthenticated) providers
 * are reported in `failures` instead of failing the whole read.
 */
export type AggregatedResult<T> = {
  items: T[]
  failures: ProviderFailure[]
}

export type CollectionQueryFilter = {
  /** Only query these providers (defaults to every registered provider) */
  providers?: TaskProviderId[]
}

export type TaskManagerOptions = {
  /**
   * Opt-in TTL cache for provider reads. Every write mutation invalidates the
   * cache of the provider it touched.
   */
  cache?: TaskCacheOptions
}

/**
 * Orchestrates every registered `TaskProvider`: concurrent cross-provider
 * reads with partial-failure aggregation, and capability-validated mutations
 * routed to the owning provider via scoped IDs.
 */
export class TaskManager {
  private readonly providers = new Map<TaskProviderId, TaskProvider>()
  private readonly cache: ProviderReadCache

  constructor(options: TaskManagerOptions = {}) {
    this.cache = new ProviderReadCache(options.cache)
  }

  registerProvider(provider: TaskProvider): void {
    if (!provider.id || provider.id.includes(':')) {
      throw new TaskValidationError(
        `Invalid provider id "${provider.id}": must be non-empty and must not contain ":"`
      )
    }
    if (this.providers.has(provider.id)) {
      throw new TaskValidationError(
        `Provider "${provider.id}" is already registered`,
        { provider: provider.id }
      )
    }
    this.providers.set(provider.id, provider)
  }

  getProviders(): TaskProvider[] {
    return [...this.providers.values()]
  }

  getProvider(id: TaskProviderId): TaskProvider | undefined {
    return this.providers.get(id)
  }

  getCapabilities(id: TaskProviderId): TaskProviderCapabilities | undefined {
    return this.providers.get(id)?.capabilities
  }

  /** Drops cached reads of one provider (e.g. after re-authentication), or of all providers */
  async invalidateCache(provider?: TaskProviderId): Promise<void> {
    await this.cache.invalidate(provider)
  }

  async listCollections(
    filter: CollectionQueryFilter = {}
  ): Promise<AggregatedResult<TaskCollection>> {
    return this.aggregate(filter.providers, (provider) =>
      this.readCollections(provider)
    )
  }

  /**
   * Lists tasks across providers, filtered by `filter` and sorted by due date,
   * priority and recency (see `TaskQueryFilter`).
   *
   * @throws {TaskValidationError} when `filter.collectionId` is not a valid scoped ID
   */
  async listTasks(
    filter: TaskQueryFilter = {}
  ): Promise<AggregatedResult<Task>> {
    const query: ProviderTaskQuery = {
      includeCompleted: needsCompletedTasks(filter),
    }
    let providerIds = filter.providers
    if (filter.collectionId !== undefined) {
      const { provider, externalId } = parseScopedId(filter.collectionId)
      query.collectionExternalId = externalId
      providerIds = (providerIds ?? [provider]).filter((id) => id === provider)
    }

    const cacheKey = `tasks:${query.includeCompleted ? 'all' : 'open'}:${query.collectionExternalId ?? '*'}`
    const result = await this.aggregate(providerIds, (provider) =>
      this.cache.read(provider.id, cacheKey, () => provider.listTasks(query))
    )
    return {
      items: result.items
        .filter((task) => matchesFilter(task, filter))
        .sort(compareTasks),
      failures: result.failures,
    }
  }

  /**
   * Creates a task in the collection identified by `input.collectionId`.
   *
   * @throws {TaskValidationError} for a blank title, malformed scoped IDs or a cross-provider parent
   * @throws {TaskNotFoundError} for an unregistered provider or unknown collection
   * @throws {TaskCapabilityError} when the provider or collection cannot store the task as requested
   */
  async createTask(input: CreateTaskInput): Promise<Task> {
    const { collectionId, parentId, ...fields } = input
    const { provider: providerId } = parseScopedId(collectionId)
    assertTitle(fields.title, providerId)
    const provider = this.requireProvider(providerId)
    assertTaskFieldsSupported(provider, { ...fields, parentId })

    const providerInput: ProviderCreateTaskInput = { ...fields }
    if (parentId !== undefined) {
      const parent = parseScopedId(parentId)
      if (parent.provider !== providerId) {
        throw new TaskValidationError(
          `Parent task "${parentId}" must belong to provider "${providerId}"`,
          { provider: providerId }
        )
      }
      providerInput.parentExternalId = parent.externalId
    }

    const collection = await this.findCollection(provider, collectionId)
    if (!collection.canCreateTask) {
      throw new TaskCapabilityError(
        `Collection "${collectionId}" does not accept new tasks`,
        { provider: providerId }
      )
    }

    return this.mutate(provider, () =>
      provider.createTask(collection, providerInput)
    )
  }

  /**
   * Updates the task identified by the scoped `taskId`.
   *
   * @throws {TaskValidationError} for a blank title or malformed scoped ID
   * @throws {TaskNotFoundError} for an unregistered provider or unknown task
   * @throws {TaskCapabilityError} when the provider cannot store a requested field or status
   */
  async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task> {
    const { provider, externalId } = this.resolve(taskId)
    assertTitle(input.title, provider.id)
    assertTaskFieldsSupported(provider, input)
    return this.mutate(provider, () => provider.updateTask(externalId, input))
  }

  /**
   * Permanently deletes the task identified by the scoped `taskId`.
   *
   * @throws {TaskCapabilityError} when the provider does not support hard deletes
   */
  async deleteTask(taskId: string): Promise<void> {
    const { provider, externalId } = this.resolve(taskId)
    if (!provider.capabilities.supportsHardDelete) {
      throw new TaskCapabilityError(
        `Provider "${provider.id}" does not support deleting tasks`,
        { provider: provider.id }
      )
    }
    return this.mutate(provider, () => provider.deleteTask(externalId))
  }

  /** @throws {TaskCapabilityError} when the provider cannot manage collections */
  async createCollection(
    providerId: TaskProviderId,
    input: CreateCollectionInput
  ): Promise<TaskCollection> {
    const provider = this.requireProvider(providerId)
    assertTitle(input.title, provider.id)
    assertCollectionMethod(provider, 'createCollection')
    return this.mutate(provider, () => provider.createCollection(input))
  }

  /** @throws {TaskCapabilityError} when the provider cannot manage collections */
  async updateCollection(
    collectionId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection> {
    const { provider, externalId } = this.resolve(collectionId)
    assertTitle(input.title, provider.id)
    assertCollectionMethod(provider, 'updateCollection')
    return this.mutate(provider, () =>
      provider.updateCollection(externalId, input)
    )
  }

  /**
   * @throws {TaskCapabilityError} when the provider cannot manage collections
   * or the collection is marked `canDelete: false`
   */
  async deleteCollection(collectionId: string): Promise<void> {
    const { provider, externalId } = this.resolve(collectionId)
    assertCollectionMethod(provider, 'deleteCollection')
    const collection = await this.findCollection(provider, collectionId)
    if (collection.canDelete === false) {
      throw new TaskCapabilityError(
        `Collection "${collectionId}" cannot be deleted`,
        { provider: provider.id }
      )
    }
    return this.mutate(provider, () => provider.deleteCollection(externalId))
  }

  /** Resolves a scoped ID to its registered provider and external ID */
  private resolve(scopedId: string): {
    provider: TaskProvider
    externalId: string
  } {
    const { provider, externalId } = parseScopedId(scopedId)
    return { provider: this.requireProvider(provider), externalId }
  }

  private async findCollection(
    provider: TaskProvider,
    collectionId: string
  ): Promise<TaskCollection> {
    const collections = await this.readCollections(provider)
    const collection = collections.find(
      (candidate) => candidate.id === collectionId
    )
    if (!collection) {
      throw new TaskNotFoundError(`Collection "${collectionId}" not found`, {
        provider: provider.id,
      })
    }
    return collection
  }

  private async readCollections(
    provider: TaskProvider
  ): Promise<TaskCollection[]> {
    try {
      return await this.cache.read(provider.id, 'collections', () =>
        provider.listCollections()
      )
    } catch (error) {
      throw toDomainError(error, provider.id)
    }
  }

  /**
   * Runs a provider write, normalising errors to domain errors. The provider's
   * cache is invalidated afterwards, even on failure, as the write may have
   * been partially applied.
   */
  private async mutate<T>(
    provider: TaskProvider,
    write: () => Promise<T>
  ): Promise<T> {
    try {
      return await write()
    } catch (error) {
      throw toDomainError(error, provider.id)
    } finally {
      await this.cache.invalidate(provider.id)
    }
  }

  /**
   * Runs `read` concurrently against the selected providers, collecting
   * results in registration order and normalising failures to domain errors.
   */
  private async aggregate<T>(
    providerIds: TaskProviderId[] | undefined,
    read: (provider: TaskProvider) => Promise<T[]>
  ): Promise<AggregatedResult<T>> {
    const ids = providerIds ?? [...this.providers.keys()]
    const settled = await Promise.allSettled(
      ids.map(async (id) => read(this.requireProvider(id)))
    )

    const result: AggregatedResult<T> = { items: [], failures: [] }
    settled.forEach((outcome, index) => {
      const provider = ids[index]
      if (outcome.status === 'fulfilled') {
        result.items.push(...outcome.value)
      } else {
        result.failures.push({
          provider,
          error: toDomainError(outcome.reason, provider),
        })
      }
    })
    return result
  }

  private requireProvider(id: TaskProviderId): TaskProvider {
    const provider = this.providers.get(id)
    if (!provider) {
      throw new TaskNotFoundError(`Provider "${id}" is not registered`, {
        provider: id,
      })
    }
    return provider
  }
}

/** Keeps domain errors as-is and wraps anything else in a `TaskProviderError` */
function toDomainError(
  error: unknown,
  provider: TaskProviderId
): TaskDomainError {
  if (error instanceof TaskDomainError) {
    return error
  }
  return new TaskProviderError(getErrorMessage(error), {
    provider,
    cause: error,
  })
}

type CollectionMethod =
  'createCollection' | 'updateCollection' | 'deleteCollection'

/**
 * Narrows `provider` to one implementing the collection CRUD `method`.
 *
 * @throws {TaskCapabilityError} when collection CRUD is unsupported or not implemented
 */
function assertCollectionMethod<K extends CollectionMethod>(
  provider: TaskProvider,
  method: K
): asserts provider is TaskProvider & Required<Pick<TaskProvider, K>> {
  assertCollectionsCrudSupported(provider)
  if (typeof provider[method] !== 'function') {
    throw new TaskCapabilityError(
      `Provider "${provider.id}" does not implement ${method}`,
      { provider: provider.id }
    )
  }
}
