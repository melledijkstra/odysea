import { TaskCapabilityError, TaskValidationError } from './errors'
import type { TaskProvider, TaskProviderId, UpdateTaskInput } from './types'

/** Task fields a mutation wants to set (`null` clears, which still needs support) */
export type RequestedTaskFields = Omit<UpdateTaskInput, 'title'> & {
  parentId?: string
}

function unsupported(
  provider: TaskProvider,
  what: string
): TaskCapabilityError {
  return new TaskCapabilityError(
    `Provider "${provider.id}" does not support ${what}`,
    { provider: provider.id }
  )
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
  const { capabilities } = provider

  if (
    fields.status !== undefined &&
    !capabilities.supportedStatuses.includes(fields.status)
  ) {
    throw unsupported(provider, `status "${fields.status}"`)
  }

  const missing = [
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

  if (missing.length > 0) {
    throw unsupported(provider, missing.join(', '))
  }
}

/** @throws {TaskCapabilityError} when the provider cannot permanently delete tasks */
export function assertHardDeleteSupported(provider: TaskProvider): void {
  if (!provider.capabilities.supportsHardDelete) {
    throw unsupported(provider, 'deleting tasks')
  }
}

/** @throws {TaskCapabilityError} when the provider cannot manage collections */
export function assertCollectionsCrudSupported(provider: TaskProvider): void {
  if (!provider.capabilities.supportsCollectionsCrud) {
    throw unsupported(provider, 'managing collections')
  }
}

/**
 * Validates a title that is being set. `undefined` (title left untouched in an
 * update) passes.
 *
 * @throws {TaskValidationError} when the title is empty or whitespace only
 */
export function assertTitleNotBlank(
  title: string | undefined,
  provider: TaskProviderId
): void {
  if (title !== undefined && title.trim() === '') {
    throw new TaskValidationError('Title must not be empty', { provider })
  }
}
