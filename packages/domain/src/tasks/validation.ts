import { TaskCapabilityError, TaskValidationError } from './errors'
import type {
  TaskProvider,
  TaskPriority,
  TaskProviderId,
  TaskStatus,
} from './types'

/** Task fields a mutation wants to set (`null` clears, which still needs support) */
export type RequestedTaskFields = {
  status?: TaskStatus
  description?: string | null
  priority?: TaskPriority | null
  dueAt?: string | null
  tags?: string[]
  parentId?: string
}

/**
 * Throws when a mutation touches a field the provider cannot store, so that
 * unsupported writes fail upfront instead of being silently dropped.
 *
 * @throws {TaskCapabilityError}
 */
export function assertTaskFieldsSupported(
  provider: TaskProvider,
  fields: RequestedTaskFields
): void {
  const { capabilities, id } = provider

  if (
    fields.status !== undefined &&
    !capabilities.supportedStatuses.includes(fields.status)
  ) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support status "${fields.status}"`,
      { provider: id }
    )
  }

  const unsupported = [
    fields.description !== undefined &&
      !capabilities.supportsDescription &&
      'description',
    fields.priority !== undefined &&
      !capabilities.supportsPriority &&
      'priority',
    fields.dueAt !== undefined && !capabilities.supportsDueDate && 'due date',
    fields.tags !== undefined &&
      fields.tags.length > 0 &&
      !capabilities.supportsTags &&
      'tags',
    fields.parentId !== undefined &&
      !capabilities.supportsSubtasks &&
      'subtasks',
  ].filter((field): field is string => typeof field === 'string')

  if (unsupported.length > 0) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support: ${unsupported.join(', ')}`,
      { provider: id }
    )
  }
}

/** @throws {TaskCapabilityError} when the provider cannot manage collections */
export function assertCollectionsCrudSupported(provider: TaskProvider): void {
  if (!provider.capabilities.supportsCollectionsCrud) {
    throw new TaskCapabilityError(
      `Provider "${provider.id}" does not support managing collections`,
      { provider: provider.id }
    )
  }
}

/** @throws {TaskValidationError} when the title is missing or blank */
export function assertTitle(
  title: string | undefined,
  provider: TaskProviderId
): void {
  if (title !== undefined && title.trim() === '') {
    throw new TaskValidationError('Title must not be empty', { provider })
  }
}
