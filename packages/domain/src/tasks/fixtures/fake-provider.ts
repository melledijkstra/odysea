import { TaskNotFoundError } from '../errors'
import { formatScopedId } from '../scoped-id'
import type {
  CreateCollectionInput,
  ProviderCreateTaskInput,
  ProviderUpdateTaskInput,
  Task,
  TaskCollection,
  TaskProvider,
  TaskProviderCapabilities,
  TaskProviderId,
  TaskProviderQuery,
  UpdateCollectionInput,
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

export const READ_ONLY_COLLECTIONS_CAPABILITIES: TaskProviderCapabilities = {
  supportedStatuses: ['todo', 'done', 'cancelled'],
  supportsCollectionsCrud: false,
  supportsDescription: true,
  supportsPriority: false,
  supportsDueDate: false,
  supportsTags: true,
  supportsSubtasks: false,
  supportsHardDelete: false,
}

export interface FakeProviderCallCounts {
  listCollections: number
  createCollection: number
  updateCollection: number
  deleteCollection: number
  listTasks: number
  getTask: number
  createTask: number
  updateTask: number
  deleteTask: number
}

export interface FakeTaskProviderOptions {
  id: TaskProviderId
  capabilities?: TaskProviderCapabilities
  collections?: TaskCollection[]
  tasks?: Task[]
  failures?: {
    listCollections?: unknown
    listTasks?: unknown
    getTask?: unknown
    createTask?: unknown
    updateTask?: unknown
    deleteTask?: unknown
  }
}

export class FakeTaskProvider implements TaskProvider {
  readonly id: TaskProviderId
  readonly capabilities: TaskProviderCapabilities
  readonly calls: FakeProviderCallCounts = {
    listCollections: 0,
    createCollection: 0,
    updateCollection: 0,
    deleteCollection: 0,
    listTasks: 0,
    getTask: 0,
    createTask: 0,
    updateTask: 0,
    deleteTask: 0,
  }
  readonly receivedQueries: Array<TaskProviderQuery | undefined> = []

  private collections: TaskCollection[]
  private tasks: Task[]
  private nextId = 100
  private failures: NonNullable<FakeTaskProviderOptions['failures']>

  constructor(options: FakeTaskProviderOptions) {
    this.id = options.id
    this.capabilities = options.capabilities ?? { ...FULL_CAPABILITIES }
    this.collections = (options.collections ?? []).map((c) => ({ ...c }))
    this.tasks = (options.tasks ?? []).map((t) => ({
      ...t,
      tags: [...t.tags],
    }))
    this.failures = { ...options.failures }
  }

  setFailures(
    failures: NonNullable<FakeTaskProviderOptions['failures']>
  ): void {
    this.failures = { ...failures }
  }

  async listCollections(): Promise<TaskCollection[]> {
    this.calls.listCollections += 1
    if (this.failures.listCollections !== undefined) {
      throw this.failures.listCollections
    }
    return this.collections.map((c) => ({ ...c }))
  }

  async createCollection(
    input: CreateCollectionInput
  ): Promise<TaskCollection> {
    this.calls.createCollection += 1
    const externalId = `col-${++this.nextId}`
    const created: TaskCollection = {
      id: formatScopedId(this.id, externalId),
      externalId,
      provider: this.id,
      title: input.title,
      description: input.description,
      kind: 'list',
      canCreateTask: true,
      canDelete: true,
      updatedAt: '2026-04-10T12:00:00.000Z',
    }
    this.collections.push(created)
    return { ...created }
  }

  async updateCollection(
    externalId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection> {
    this.calls.updateCollection += 1
    const existing = this.collections.find((c) => c.externalId === externalId)
    if (!existing) {
      throw new TaskNotFoundError(`Collection "${externalId}" not found`, {
        provider: this.id,
        resourceId: formatScopedId(this.id, externalId),
      })
    }
    if (input.title !== undefined) {
      existing.title = input.title
    }
    if (input.description === null) {
      delete existing.description
    } else if (input.description !== undefined) {
      existing.description = input.description
    }
    existing.updatedAt = '2026-04-10T12:30:00.000Z'
    return { ...existing }
  }

  async deleteCollection(externalId: string): Promise<void> {
    this.calls.deleteCollection += 1
    const idx = this.collections.findIndex((c) => c.externalId === externalId)
    if (idx === -1) {
      throw new TaskNotFoundError(`Collection "${externalId}" not found`, {
        provider: this.id,
        resourceId: formatScopedId(this.id, externalId),
      })
    }
    const scopedId = this.collections[idx].id
    this.collections.splice(idx, 1)
    this.tasks = this.tasks.filter((t) => t.collectionId !== scopedId)
  }

  async listTasks(query?: TaskProviderQuery): Promise<Task[]> {
    this.calls.listTasks += 1
    this.receivedQueries.push(query)
    if (this.failures.listTasks !== undefined) {
      throw this.failures.listTasks
    }
    let result = this.tasks.map((t) => ({ ...t, tags: [...t.tags] }))
    if (query?.collectionExternalId) {
      const targetCollection = this.collections.find(
        (c) => c.externalId === query.collectionExternalId
      )
      if (targetCollection?.kind !== 'smart_view') {
        const scopedCollectionId = formatScopedId(
          this.id,
          query.collectionExternalId
        )
        result = result.filter((t) => t.collectionId === scopedCollectionId)
      }
    }
    if (!query?.includeCompleted) {
      result = result.filter(
        (t) => t.status !== 'done' && t.status !== 'cancelled'
      )
    }
    return result
  }

  async getTask(externalId: string): Promise<Task> {
    this.calls.getTask += 1
    if (this.failures.getTask !== undefined) {
      throw this.failures.getTask
    }
    const found = this.tasks.find((t) => t.externalId === externalId)
    if (!found) {
      throw new TaskNotFoundError(`Task "${externalId}" not found`, {
        provider: this.id,
        resourceId: formatScopedId(this.id, externalId),
      })
    }
    return { ...found, tags: [...found.tags] }
  }

  async createTask(input: ProviderCreateTaskInput): Promise<Task> {
    this.calls.createTask += 1
    if (this.failures.createTask !== undefined) {
      throw this.failures.createTask
    }
    const externalId = `task-${++this.nextId}`
    const created: Task = {
      id: formatScopedId(this.id, externalId),
      externalId,
      provider: this.id,
      collectionId: formatScopedId(this.id, input.collectionExternalId),
      title: input.title,
      description: input.description,
      status: input.status ?? 'todo',
      priority: input.priority,
      dueAt: input.dueAt,
      tags: input.tags ? [...input.tags] : [],
      parentId: input.parentExternalId
        ? formatScopedId(this.id, input.parentExternalId)
        : undefined,
      createdAt: '2026-04-10T12:00:00.000Z',
      updatedAt: '2026-04-10T12:00:00.000Z',
    }
    this.tasks.push(created)
    return { ...created, tags: [...created.tags] }
  }

  async updateTask(
    externalId: string,
    input: ProviderUpdateTaskInput
  ): Promise<Task> {
    this.calls.updateTask += 1
    if (this.failures.updateTask !== undefined) {
      throw this.failures.updateTask
    }
    const existing = this.tasks.find((t) => t.externalId === externalId)
    if (!existing) {
      throw new TaskNotFoundError(`Task "${externalId}" not found`, {
        provider: this.id,
        resourceId: formatScopedId(this.id, externalId),
      })
    }
    if (input.title !== undefined) existing.title = input.title
    if (input.description === null) {
      delete existing.description
    } else if (input.description !== undefined) {
      existing.description = input.description
    }
    if (input.status !== undefined) existing.status = input.status
    if (input.priority === null) {
      delete existing.priority
    } else if (input.priority !== undefined) {
      existing.priority = input.priority
    }
    if (input.dueAt === null) {
      delete existing.dueAt
    } else if (input.dueAt !== undefined) {
      existing.dueAt = input.dueAt
    }
    if (input.tags !== undefined) existing.tags = [...input.tags]
    if (input.parentExternalId === null) {
      delete existing.parentId
    } else if (input.parentExternalId !== undefined) {
      existing.parentId = formatScopedId(this.id, input.parentExternalId)
    }
    existing.updatedAt = '2026-04-10T13:00:00.000Z'
    return { ...existing, tags: [...existing.tags] }
  }

  async deleteTask(externalId: string): Promise<void> {
    this.calls.deleteTask += 1
    if (this.failures.deleteTask !== undefined) {
      throw this.failures.deleteTask
    }
    const idx = this.tasks.findIndex((t) => t.externalId === externalId)
    if (idx === -1) {
      throw new TaskNotFoundError(`Task "${externalId}" not found`, {
        provider: this.id,
        resourceId: formatScopedId(this.id, externalId),
      })
    }
    this.tasks.splice(idx, 1)
  }
}
