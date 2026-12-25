import { TaskCapabilityError, TaskValidationError } from './errors'
import { parseIsoDateOrThrow } from './query'
import { parseScopedId } from './scoped-id'
import type { TaskProvider, TaskProviderId, UpdateTaskInput } from './types'

export function assertNonEmptyTitle(
  title: string,
  provider?: TaskProviderId
): void {
  if (title.trim().length === 0) {
    throw new TaskValidationError('Title must be a non-empty string', {
      provider,
      field: 'title',
    })
  }
}

export function assertValidOptionalDate(
  value: string | null | undefined,
  field: string,
  provider?: TaskProviderId
): void {
  if (value !== undefined && value !== null) {
    parseIsoDateOrThrow(value, field, provider)
  }
}

export function assertTaskMutationCapabilities(
  provider: TaskProvider,
  fields: Omit<UpdateTaskInput, 'title'>,
  options: { isUpdate: boolean }
): void {
  const { capabilities, id } = provider

  if (
    fields.status !== undefined &&
    !capabilities.supportedStatuses.includes(fields.status)
  ) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support status "${fields.status}"`,
      { provider: id, capability: 'supportedStatuses' }
    )
  }

  if (fields.description !== undefined && !capabilities.supportsDescription) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support task descriptions`,
      { provider: id, capability: 'supportsDescription' }
    )
  }

  if (fields.priority !== undefined && !capabilities.supportsPriority) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support task priorities`,
      { provider: id, capability: 'supportsPriority' }
    )
  }

  if (fields.dueAt !== undefined && !capabilities.supportsDueDate) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support task due dates`,
      { provider: id, capability: 'supportsDueDate' }
    )
  }

  const requestingTags = options.isUpdate
    ? fields.tags !== undefined
    : fields.tags !== undefined && fields.tags.length > 0
  if (requestingTags && !capabilities.supportsTags) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support task tags`,
      { provider: id, capability: 'supportsTags' }
    )
  }

  if (fields.parentId !== undefined && !capabilities.supportsSubtasks) {
    throw new TaskCapabilityError(
      `Provider "${id}" does not support subtasks`,
      { provider: id, capability: 'supportsSubtasks' }
    )
  }
}

export function resolveParentExternalId(
  providerId: TaskProviderId,
  parentId: string | null | undefined
): string | null | undefined {
  if (parentId === undefined || parentId === null) {
    return parentId
  }

  const parsed = parseScopedId(parentId)
  if (parsed.provider !== providerId) {
    throw new TaskValidationError(
      `Parent task "${parentId}" does not belong to provider "${providerId}"`,
      { provider: providerId, field: 'parentId' }
    )
  }
  return parsed.externalId
}
