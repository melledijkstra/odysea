import type { IStorage } from '@melledijkstra/storage'
import type { TaskDomainError } from './errors'

export type TaskProviderId = string

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export type TaskCollectionKind = 'list' | 'repository' | 'smart_view'

export interface TaskCollection {
  id: string
  externalId: string
  provider: TaskProviderId
  title: string
  description?: string
  kind: TaskCollectionKind
  isDefault?: boolean
  canCreateTask: boolean
  canDelete?: boolean
  externalUrl?: string
  updatedAt?: string
}

export interface Task {
  id: string
  externalId: string
  provider: TaskProviderId
  collectionId: string
  title: string
  description?: string
  status: TaskStatus
  priority?: TaskPriority
  dueAt?: string
  tags: string[]
  parentId?: string
  externalUrl?: string
  createdAt?: string
  updatedAt?: string
  completedAt?: string
  metadata?: Record<string, unknown>
}

export interface TaskProviderCapabilities {
  supportedStatuses: readonly TaskStatus[]
  supportsCollectionsCrud: boolean
  supportsDescription: boolean
  supportsPriority: boolean
  supportsDueDate: boolean
  supportsTags: boolean
  supportsSubtasks: boolean
  supportsHardDelete: boolean
}

export interface CreateCollectionInput {
  title: string
  description?: string
}

export interface UpdateCollectionInput {
  title?: string
  description?: string | null
}

export interface TaskCreateBaseFields {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  dueAt?: string
  tags?: string[]
}

export interface CreateTaskInput extends TaskCreateBaseFields {
  collectionId: string
  parentId?: string
}

export interface ProviderCreateTaskInput extends TaskCreateBaseFields {
  collectionExternalId: string
  parentExternalId?: string
}

export interface TaskUpdateBaseFields {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority | null
  dueAt?: string | null
  tags?: string[]
}

export interface UpdateTaskInput extends TaskUpdateBaseFields {
  parentId?: string | null
}

export interface ProviderUpdateTaskInput extends TaskUpdateBaseFields {
  parentExternalId?: string | null
}

export interface TaskQueryFilter {
  providers?: TaskProviderId[]
  collectionId?: string
  statuses?: TaskStatus[]
  includeCompleted?: boolean
  tags?: string[]
  dueBefore?: string
  dueAfter?: string
  search?: string
}

export interface TaskProviderQuery {
  collectionExternalId?: string
  includeCompleted?: boolean
}

export interface TaskProvider {
  readonly id: TaskProviderId
  readonly capabilities: TaskProviderCapabilities
  listCollections(): Promise<TaskCollection[]>
  createCollection?(input: CreateCollectionInput): Promise<TaskCollection>
  updateCollection?(
    externalId: string,
    input: UpdateCollectionInput
  ): Promise<TaskCollection>
  deleteCollection?(externalId: string): Promise<void>
  listTasks(query?: TaskProviderQuery): Promise<Task[]>
  getTask?(externalId: string): Promise<Task>
  createTask(input: ProviderCreateTaskInput): Promise<Task>
  updateTask(externalId: string, input: ProviderUpdateTaskInput): Promise<Task>
  deleteTask?(externalId: string): Promise<void>
}

export interface ProviderFailure {
  provider: TaskProviderId
  error: TaskDomainError
}

export interface AggregatedResult<T> {
  items: T[]
  failures: ProviderFailure[]
}

export interface ParsedScopedId {
  provider: TaskProviderId
  externalId: string
}

export interface ListCollectionsOptions {
  providers?: TaskProviderId[]
}

export interface TaskManagerCacheOptions {
  storage: IStorage
  ttlMs: number
  keyPrefix?: string
}

export interface TaskManagerOptions {
  providers?: TaskProvider[]
  cache?: TaskManagerCacheOptions
}
