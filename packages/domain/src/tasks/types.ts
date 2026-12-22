/**
 * Canonical task & collection domain model shared by every task provider
 * (Odysea-native tasks, Google Tasks, GitHub Issues/PRs, ...).
 *
 * All timestamps are ISO 8601 strings so that domain objects stay
 * JSON-serialisable (e.g. when cached in `localStorage` via `IStorage`).
 */

import type { TaskDomainError } from './errors'

/**
 * Identifier of a task provider. Used as the prefix of every scoped ID
 * (`<provider>:<externalId>`), so it must never contain a `:`.
 */
export type TaskProviderId = 'odysea' | 'google' | 'github' | (string & {})

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export type TaskCollectionKind = 'list' | 'repository' | 'smart_view'

export type TaskCollection = {
  /** Scoped ID: `<provider>:<externalId>` */
  id: string
  /** ID of the collection inside its provider */
  externalId: string
  provider: TaskProviderId
  title: string
  description?: string
  kind: TaskCollectionKind
  isDefault?: boolean
  canCreateTask: boolean
  /** `false` blocks deletion; when omitted, `supportsCollectionsCrud` decides */
  canDelete?: boolean
  externalUrl?: string
  updatedAt?: string
}

export type Task = {
  /** Scoped ID: `<provider>:<externalId>` */
  id: string
  /** ID of the task inside its provider */
  externalId: string
  provider: TaskProviderId
  /** Scoped ID of the collection the task belongs to */
  collectionId: string
  title: string
  description?: string
  status: TaskStatus
  priority?: TaskPriority
  dueAt?: string
  tags: string[]
  /** Scoped ID of the parent task (subtasks) */
  parentId?: string
  externalUrl?: string
  createdAt?: string
  updatedAt?: string
  completedAt?: string
  /** Provider-specific extras that do not fit the canonical model */
  metadata?: Record<string, unknown>
}

export type TaskProviderCapabilities = {
  supportedStatuses: TaskStatus[]
  supportsCollectionsCrud: boolean
  supportsDescription: boolean
  supportsPriority: boolean
  supportsDueDate: boolean
  supportsTags: boolean
  supportsSubtasks: boolean
  supportsHardDelete: boolean
}

export type CreateTaskInput = {
  /** Scoped ID of the collection to create the task in */
  collectionId: string
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  dueAt?: string
  tags?: string[]
  /** Scoped ID of the parent task, must belong to the same provider */
  parentId?: string
}

/**
 * Partial task update. `undefined` leaves a field untouched,
 * `null` clears an optional field.
 */
export type UpdateTaskInput = {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority | null
  dueAt?: string | null
  tags?: string[]
}

export type CreateCollectionInput = {
  title: string
  description?: string
}

export type UpdateCollectionInput = {
  title?: string
  description?: string | null
}

/**
 * Cross-provider task query used to power Smart Views
 * (`Today`, `Upcoming`, `All Tasks`, ...).
 */
export type TaskQueryFilter = {
  /** Only query these providers (defaults to every registered provider) */
  providers?: TaskProviderId[]
  /**
   * Scoped collection ID. Only the owning provider is queried, and it decides
   * which tasks belong to the collection (smart views may span repositories).
   */
  collectionId?: string
  /** Only include tasks with one of these statuses. Takes precedence over `includeCompleted`. */
  statuses?: TaskStatus[]
  /** Include `done` and `cancelled` tasks when `statuses` is not set. Defaults to `false`. */
  includeCompleted?: boolean
  /** Only include tasks that have every one of these tags */
  tags?: string[]
  /** Only include tasks due at or before this ISO 8601 timestamp */
  dueBefore?: string
  /** Only include tasks due at or after this ISO 8601 timestamp */
  dueAfter?: string
  /** Case-insensitive match against task title and description */
  search?: string
}

/** Query a provider receives from the `TaskManager`, using provider-local IDs */
export type ProviderTaskQuery = {
  collectionExternalId?: string
  /** Whether the provider must return `done` / `cancelled` tasks */
  includeCompleted: boolean
}

export type CollectionQueryFilter = {
  /** Only query these providers (defaults to every registered provider) */
  providers?: TaskProviderId[]
}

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

export type ProviderCreateTaskInput = Omit<
  CreateTaskInput,
  'collectionId' | 'parentId'
> & {
  parentExternalId?: string
}

/**
 * Adapter contract every task source implements. Providers work with
 * provider-local (external) IDs as input, and return canonical domain objects
 * whose `id`, `collectionId` and `parentId` fields are scoped IDs
 * (see `formatScopedId`).
 *
 * The `TaskManager` validates mutations against `capabilities` before calling
 * the provider, so providers only receive operations they declared support for.
 */
export interface TaskProvider {
  readonly id: TaskProviderId
  readonly capabilities: TaskProviderCapabilities

  listCollections(): Promise<TaskCollection[]>
  listTasks(query: ProviderTaskQuery): Promise<Task[]>
  createTask(
    collection: TaskCollection,
    input: ProviderCreateTaskInput
  ): Promise<Task>
  updateTask(externalId: string, input: UpdateTaskInput): Promise<Task>
  deleteTask(externalId: string): Promise<void>

  /** Required when `capabilities.supportsCollectionsCrud` is `true` */
  createCollection?(input: CreateCollectionInput): Promise<TaskCollection>
  /** Required when `capabilities.supportsCollectionsCrud` is `true` */
  updateCollection?(
    externalId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection>
  /** Required when `capabilities.supportsCollectionsCrud` is `true` */
  deleteCollection?(externalId: string): Promise<void>
}
