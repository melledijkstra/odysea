import { TaskCache } from './cache'
import {
  assertNonEmptyTitle,
  assertTaskMutationCapabilities,
  assertValidOptionalDate,
  resolveParentExternalId,
} from './capabilities'
import {
  normalizeTaskError,
  TaskCapabilityError,
  TaskNotFoundError,
  TaskValidationError,
} from './errors'
import { filterAndSortTasks, parseDateBounds } from './query'
import { assertValidProviderId, parseScopedId } from './scoped-id'
import type {
  AggregatedResult,
  CreateCollectionInput,
  CreateTaskInput,
  ListCollectionsOptions,
  ProviderCreateTaskInput,
  ProviderFailure,
  ProviderUpdateTaskInput,
  Task,
  TaskCollection,
  TaskManagerOptions,
  TaskProvider,
  TaskProviderCapabilities,
  TaskProviderId,
  TaskProviderQuery,
  TaskQueryFilter,
  UpdateCollectionInput,
  UpdateTaskInput,
} from './types'

export class TaskManager {
  private readonly providers = new Map<TaskProviderId, TaskProvider>()
  private readonly cache?: TaskCache

  constructor(options: TaskManagerOptions = {}) {
    if (options.cache) {
      this.cache = new TaskCache(options.cache)
    }
    for (const provider of options.providers ?? []) {
      this.registerProvider(provider)
    }
  }

  registerProvider(provider: TaskProvider): void {
    assertValidProviderId(provider.id, 'provider.id')
    if (this.providers.has(provider.id)) {
      throw new TaskValidationError(
        `Provider "${provider.id}" is already registered`,
        { provider: provider.id, field: 'provider.id' }
      )
    }
    this.providers.set(provider.id, provider)
  }

  getProviders(): TaskProvider[] {
    return Array.from(this.providers.values())
  }

  getProvider(providerId: TaskProviderId): TaskProvider | undefined {
    return this.providers.get(providerId)
  }

  getCapabilities(
    providerId: TaskProviderId
  ): TaskProviderCapabilities | undefined {
    return this.providers.get(providerId)?.capabilities
  }

  async invalidateCache(providerId?: TaskProviderId): Promise<void> {
    if (!this.cache) {
      return
    }
    if (providerId !== undefined) {
      await this.cache.invalidateProvider(providerId)
      return
    }
    await this.cache.invalidateAll()
  }

  async listCollections(
    options: ListCollectionsOptions = {}
  ): Promise<AggregatedResult<TaskCollection>> {
    return this.fanOutProviders(options.providers, (provider) =>
      this.fetchProviderCollections(provider)
    )
  }

  async createCollection(
    providerId: TaskProviderId,
    input: CreateCollectionInput
  ): Promise<TaskCollection> {
    const provider = this.requireProvider(providerId)
    const createFn = this.requireCollectionMutation(
      provider,
      provider.createCollection,
      'creating'
    )
    assertNonEmptyTitle(input.title, provider.id)

    return this.runProviderCall(provider.id, async () => {
      const created = await createFn.call(provider, input)
      await this.cache?.invalidateCollections(provider.id)
      return created
    })
  }

  async updateCollection(
    collectionId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection> {
    const { provider: providerId, externalId } = parseScopedId(collectionId)
    const provider = this.requireProvider(providerId)
    const updateFn = this.requireCollectionMutation(
      provider,
      provider.updateCollection,
      'updating'
    )
    if (input.title !== undefined) {
      assertNonEmptyTitle(input.title, provider.id)
    }

    return this.runProviderCall(provider.id, async () => {
      const updated = await updateFn.call(provider, externalId, input)
      await this.cache?.invalidateCollections(provider.id)
      return updated
    })
  }

  async deleteCollection(collectionId: string): Promise<void> {
    const { provider: providerId, externalId } = parseScopedId(collectionId)
    const provider = this.requireProvider(providerId)
    const deleteFn = this.requireCollectionMutation(
      provider,
      provider.deleteCollection,
      'deleting'
    )

    const collections = await this.runProviderCall(provider.id, () =>
      this.fetchProviderCollections(provider)
    )
    const target = collections.find(
      (c) => c.id === collectionId || c.externalId === externalId
    )
    if (target && target.canDelete === false) {
      throw new TaskCapabilityError(
        `Collection "${collectionId}" cannot be deleted`,
        { provider: provider.id, capability: 'canDelete' }
      )
    }

    await this.runProviderCall(provider.id, async () => {
      await deleteFn.call(provider, externalId)
      await this.cache?.invalidateProvider(provider.id)
    })
  }

  async listTasks(
    filter: TaskQueryFilter = {}
  ): Promise<AggregatedResult<Task>> {
    const bounds = parseDateBounds(filter)
    const parsedCollection =
      filter.collectionId !== undefined
        ? parseScopedId(filter.collectionId)
        : undefined

    let targetProviderIds: TaskProviderId[] | undefined = filter.providers
    if (parsedCollection !== undefined) {
      if (
        filter.providers !== undefined &&
        !filter.providers.includes(parsedCollection.provider)
      ) {
        return { items: [], failures: [] }
      }
      targetProviderIds = [parsedCollection.provider]
    }

    const includeCompleted = Boolean(
      filter.includeCompleted ||
      filter.statuses?.some((s) => s === 'done' || s === 'cancelled')
    )
    const providerQuery: TaskProviderQuery = {
      collectionExternalId: parsedCollection?.externalId,
      includeCompleted,
    }

    const { items, failures } = await this.fanOutProviders(
      targetProviderIds,
      (provider) => this.fetchProviderTasks(provider, providerQuery)
    )

    return {
      items: filterAndSortTasks(items, filter, bounds),
      failures,
    }
  }

  async getTask(taskId: string): Promise<Task> {
    const { provider: providerId, externalId } = parseScopedId(taskId)
    const provider = this.requireProvider(providerId)

    return this.runProviderCall(provider.id, async () => {
      if (provider.getTask) {
        return provider.getTask(externalId)
      }
      const tasks = await this.fetchProviderTasks(provider, {
        includeCompleted: true,
      })
      const found = tasks.find(
        (task) => task.id === taskId || task.externalId === externalId
      )
      if (!found) {
        throw new TaskNotFoundError(`Task "${taskId}" not found`, {
          provider: provider.id,
          resourceId: taskId,
        })
      }
      return found
    })
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const { provider: providerId, externalId: collectionExternalId } =
      parseScopedId(input.collectionId)
    const provider = this.requireProvider(providerId)

    assertNonEmptyTitle(input.title, provider.id)
    assertValidOptionalDate(input.dueAt, 'dueAt', provider.id)
    assertTaskMutationCapabilities(provider, input, { isUpdate: false })
    const parentExternalId = resolveParentExternalId(
      provider.id,
      input.parentId
    )

    const collections = await this.runProviderCall(provider.id, () =>
      this.fetchProviderCollections(provider)
    )
    const collection = collections.find(
      (c) =>
        c.id === input.collectionId || c.externalId === collectionExternalId
    )
    if (!collection) {
      throw new TaskNotFoundError(
        `Collection "${input.collectionId}" not found`,
        { provider: provider.id, resourceId: input.collectionId }
      )
    }
    if (!collection.canCreateTask) {
      throw new TaskCapabilityError(
        `Collection "${input.collectionId}" does not allow creating tasks`,
        { provider: provider.id, capability: 'canCreateTask' }
      )
    }

    const providerInput: ProviderCreateTaskInput = {
      collectionExternalId,
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      dueAt: input.dueAt,
      tags: input.tags,
      parentExternalId: parentExternalId ?? undefined,
    }

    return this.runProviderCall(provider.id, async () => {
      const created = await provider.createTask(providerInput)
      await this.cache?.invalidateTasks(provider.id)
      return created
    })
  }

  async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task> {
    const { provider: providerId, externalId } = parseScopedId(taskId)
    const provider = this.requireProvider(providerId)

    if (input.title !== undefined) {
      assertNonEmptyTitle(input.title, provider.id)
    }
    assertValidOptionalDate(input.dueAt, 'dueAt', provider.id)
    assertTaskMutationCapabilities(provider, input, { isUpdate: true })
    const parentExternalId = resolveParentExternalId(
      provider.id,
      input.parentId
    )

    const providerInput: ProviderUpdateTaskInput = {
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      dueAt: input.dueAt,
      tags: input.tags,
      parentExternalId,
    }

    return this.runProviderCall(provider.id, async () => {
      const updated = await provider.updateTask(externalId, providerInput)
      await this.cache?.invalidateTasks(provider.id)
      return updated
    })
  }

  async deleteTask(taskId: string): Promise<void> {
    const { provider: providerId, externalId } = parseScopedId(taskId)
    const provider = this.requireProvider(providerId)

    if (!provider.capabilities.supportsHardDelete || !provider.deleteTask) {
      throw new TaskCapabilityError(
        `Provider "${provider.id}" does not support hard deleting tasks`,
        { provider: provider.id, capability: 'supportsHardDelete' }
      )
    }

    const deleteFn = provider.deleteTask
    await this.runProviderCall(provider.id, async () => {
      await deleteFn.call(provider, externalId)
      await this.cache?.invalidateTasks(provider.id)
    })
  }

  private requireProvider(providerId: TaskProviderId): TaskProvider {
    const provider = this.providers.get(providerId)
    if (!provider) {
      throw new TaskNotFoundError(
        `Task provider "${providerId}" is not registered`,
        { provider: providerId, resourceId: providerId }
      )
    }
    return provider
  }

  private requireCollectionMutation<T>(
    provider: TaskProvider,
    method: T | undefined,
    verb: string
  ): T {
    if (!provider.capabilities.supportsCollectionsCrud || !method) {
      throw new TaskCapabilityError(
        `Provider "${provider.id}" does not support ${verb} collections`,
        { provider: provider.id, capability: 'supportsCollectionsCrud' }
      )
    }
    return method
  }

  private async runProviderCall<T>(
    providerId: TaskProviderId,
    operation: () => Promise<T>
  ): Promise<T> {
    try {
      return await operation()
    } catch (error) {
      throw normalizeTaskError(error, providerId)
    }
  }

  private async fanOutProviders<T>(
    providerIds: TaskProviderId[] | undefined,
    fetch: (provider: TaskProvider) => Promise<T[]>
  ): Promise<AggregatedResult<T>> {
    const { resolvedProviders, failures } =
      this.resolveTargetProviders(providerIds)

    const settled = await Promise.allSettled(
      resolvedProviders.map((provider) => fetch(provider))
    )

    const items: T[] = []
    for (let i = 0; i < settled.length; i += 1) {
      const result = settled[i]
      const providerId = resolvedProviders[i].id
      if (result.status === 'fulfilled') {
        items.push(...result.value)
      } else {
        failures.push({
          provider: providerId,
          error: normalizeTaskError(result.reason, providerId),
        })
      }
    }

    return { items, failures }
  }

  private async fetchProviderCollections(
    provider: TaskProvider
  ): Promise<TaskCollection[]> {
    const cached = await this.cache?.getCollections(provider.id)
    if (cached !== undefined) {
      return cached
    }
    const collections = await provider.listCollections()
    await this.cache?.setCollections(provider.id, collections)
    return collections
  }

  private async fetchProviderTasks(
    provider: TaskProvider,
    query: TaskProviderQuery
  ): Promise<Task[]> {
    const cached = await this.cache?.getTasks(provider.id, query)
    if (cached !== undefined) {
      return cached
    }
    const tasks = await provider.listTasks(query)
    await this.cache?.setTasks(provider.id, query, tasks)
    return tasks
  }

  private resolveTargetProviders(providerIds?: TaskProviderId[]): {
    resolvedProviders: TaskProvider[]
    failures: ProviderFailure[]
  } {
    if (providerIds === undefined) {
      return {
        resolvedProviders: Array.from(this.providers.values()),
        failures: [],
      }
    }

    const uniqueIds = Array.from(new Set(providerIds))
    const resolvedProviders: TaskProvider[] = []
    const failures: ProviderFailure[] = []

    for (const id of uniqueIds) {
      const provider = this.providers.get(id)
      if (provider) {
        resolvedProviders.push(provider)
      } else {
        failures.push({
          provider: id,
          error: new TaskNotFoundError(
            `Task provider "${id}" is not registered`,
            { provider: id, resourceId: id }
          ),
        })
      }
    }

    return { resolvedProviders, failures }
  }
}
