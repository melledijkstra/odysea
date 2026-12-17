import { TaskNotFoundError } from '../errors'
import { formatScopedId } from '../scoped-id'
import type {
  CreateCollectionInput,
  ProviderCreateTaskInput,
  ProviderTaskQuery,
  Task,
  TaskCollection,
  TaskProvider,
  TaskProviderCapabilities,
  TaskProviderId,
  UpdateCollectionInput,
  UpdateTaskInput,
} from '../types'

export const FULL_CAPABILITIES: TaskProviderCapabilities = {
  supportedStatuses: ['todo', 'in_progress', 'done', 'cancelled'],
  supportsCollectionsCrud: true,
  supportsDescription: true,
  supportsPriority: true,
  supportsDueDate: true,
  supportsTags: true,
  supportsSubtasks: true,
  supportsHardDelete: true,
}

/** Resembles an issue tracker: open/closed only, no due dates or hard deletes */
export const LIMITED_CAPABILITIES: TaskProviderCapabilities = {
  supportedStatuses: ['todo', 'done'],
  supportsCollectionsCrud: false,
  supportsDescription: true,
  supportsPriority: false,
  supportsDueDate: false,
  supportsTags: true,
  supportsSubtasks: false,
  supportsHardDelete: false,
}

export type FakeTaskProviderOptions = {
  id: TaskProviderId
  capabilities?: TaskProviderCapabilities
  collections?: TaskCollection[]
  tasks?: Task[]
}

const COMPLETED_STATUSES = new Set(['done', 'cancelled'])

/**
 * In-memory `TaskProvider` for tests. Set `failure` to make every call reject,
 * simulating an unauthenticated or unreachable provider.
 */
export class FakeTaskProvider implements TaskProvider {
  readonly id: TaskProviderId
  readonly capabilities: TaskProviderCapabilities
  collections: TaskCollection[]
  tasks: Task[]
  failure?: unknown
  private nextId = 1

  constructor(options: FakeTaskProviderOptions) {
    this.id = options.id
    this.capabilities = options.capabilities ?? FULL_CAPABILITIES
    this.collections = structuredClone(options.collections ?? [])
    this.tasks = structuredClone(options.tasks ?? [])
  }

  async listCollections(): Promise<TaskCollection[]> {
    this.throwIfFailing()
    return structuredClone(this.collections)
  }

  async listTasks(query: ProviderTaskQuery): Promise<Task[]> {
    this.throwIfFailing()
    const collectionId =
      query.collectionExternalId === undefined
        ? undefined
        : formatScopedId(this.id, query.collectionExternalId)
    return structuredClone(
      this.tasks.filter(
        (task) =>
          (collectionId === undefined || task.collectionId === collectionId) &&
          (query.includeCompleted || !COMPLETED_STATUSES.has(task.status))
      )
    )
  }

  async createTask(
    collection: TaskCollection,
    input: ProviderCreateTaskInput
  ): Promise<Task> {
    this.throwIfFailing()
    const externalId = `new-${this.nextId++}`
    const { parentExternalId, ...fields } = input
    const task: Task = {
      ...fields,
      id: formatScopedId(this.id, externalId),
      externalId,
      provider: this.id,
      collectionId: collection.id,
      status: input.status ?? 'todo',
      tags: input.tags ?? [],
      parentId:
        parentExternalId === undefined
          ? undefined
          : formatScopedId(this.id, parentExternalId),
    }
    this.tasks.push(task)
    return structuredClone(task)
  }

  async updateTask(externalId: string, input: UpdateTaskInput): Promise<Task> {
    this.throwIfFailing()
    const task = this.findTask(externalId)
    const { description, priority, dueAt, ...fields } = input
    Object.assign(task, fields)
    if (description !== undefined) task.description = description ?? undefined
    if (priority !== undefined) task.priority = priority ?? undefined
    if (dueAt !== undefined) task.dueAt = dueAt ?? undefined
    return structuredClone(task)
  }

  async deleteTask(externalId: string): Promise<void> {
    this.throwIfFailing()
    const task = this.findTask(externalId)
    this.tasks = this.tasks.filter((candidate) => candidate !== task)
  }

  async createCollection(
    input: CreateCollectionInput
  ): Promise<TaskCollection> {
    this.throwIfFailing()
    const externalId = `list-${this.nextId++}`
    const collection: TaskCollection = {
      ...input,
      id: formatScopedId(this.id, externalId),
      externalId,
      provider: this.id,
      kind: 'list',
      canCreateTask: true,
      canDelete: true,
    }
    this.collections.push(collection)
    return structuredClone(collection)
  }

  async updateCollection(
    externalId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection> {
    this.throwIfFailing()
    const collection = this.findCollection(externalId)
    if (input.title !== undefined) collection.title = input.title
    if (input.description !== undefined) {
      collection.description = input.description ?? undefined
    }
    return structuredClone(collection)
  }

  async deleteCollection(externalId: string): Promise<void> {
    this.throwIfFailing()
    const collection = this.findCollection(externalId)
    this.collections = this.collections.filter(
      (candidate) => candidate !== collection
    )
  }

  private findTask(externalId: string): Task {
    const task = this.tasks.find(
      (candidate) => candidate.externalId === externalId
    )
    if (!task) {
      throw new TaskNotFoundError(`Task "${externalId}" not found`, {
        provider: this.id,
      })
    }
    return task
  }

  private findCollection(externalId: string): TaskCollection {
    const collection = this.collections.find(
      (candidate) => candidate.externalId === externalId
    )
    if (!collection) {
      throw new TaskNotFoundError(`Collection "${externalId}" not found`, {
        provider: this.id,
      })
    }
    return collection
  }

  private throwIfFailing(): void {
    if (this.failure !== undefined) {
      throw this.failure
    }
  }
}
