import { TaskValidationError } from './errors'
import type { ParsedScopedId, TaskProviderId } from './types'

const SCOPED_ID_SEPARATOR = ':'

/**
 * Validates that a provider ID is non-empty and does not contain the scoped ID separator.
 */
export function assertValidProviderId(
  provider: TaskProviderId,
  field = 'provider'
): void {
  if (provider.trim().length === 0 || provider.includes(SCOPED_ID_SEPARATOR)) {
    throw new TaskValidationError(
      `Invalid provider ID "${provider}": must be non-empty and must not contain "${SCOPED_ID_SEPARATOR}"`,
      { field }
    )
  }
}

/**
 * Formats a provider ID and external ID into a canonical scoped ID (`<provider>:<externalId>`).
 */
export function formatScopedId(
  provider: TaskProviderId,
  externalId: string
): string {
  assertValidProviderId(provider, 'provider')

  if (externalId.trim().length === 0) {
    throw new TaskValidationError('External ID must be a non-empty string', {
      provider,
      field: 'externalId',
    })
  }

  return `${provider}${SCOPED_ID_SEPARATOR}${externalId}`
}

/**
 * Parses a scoped ID (`<provider>:<externalId>`) by splitting on the first colon.
 */
export function parseScopedId(scopedId: string): ParsedScopedId {
  const separatorIndex = scopedId.indexOf(SCOPED_ID_SEPARATOR)
  if (separatorIndex <= 0 || separatorIndex === scopedId.length - 1) {
    throw new TaskValidationError(
      `Invalid scoped ID "${scopedId}": expected "<provider>:<externalId>"`,
      { field: 'id' }
    )
  }

  const provider = scopedId.slice(0, separatorIndex)
  const externalId = scopedId.slice(separatorIndex + 1)

  if (provider.trim().length === 0 || externalId.trim().length === 0) {
    throw new TaskValidationError(
      `Invalid scoped ID "${scopedId}": provider and externalId must be non-empty`,
      { field: 'id' }
    )
  }

  return { provider, externalId }
}
