import { TaskValidationError } from './errors'
import type { TaskProviderId } from './types'

const SEPARATOR = ':'

export type ScopedId = {
  provider: TaskProviderId
  externalId: string
}

/**
 * @throws {TaskValidationError} when the provider id is empty or contains a
 * `:`, which would make scoped IDs ambiguous
 */
export function assertValidProviderId(provider: TaskProviderId): void {
  if (!provider || provider.includes(SEPARATOR)) {
    throw new TaskValidationError(
      `Invalid provider id "${provider}": must be non-empty and must not contain "${SEPARATOR}"`
    )
  }
}

/**
 * Builds a scoped ID (`<provider>:<externalId>`) that uniquely identifies a
 * task or collection across providers, e.g. `github:owner/repo#42`.
 *
 * @throws {TaskValidationError} when the provider is empty or contains a `:`,
 * or the external ID is empty
 */
export function formatScopedId(
  provider: TaskProviderId,
  externalId: string
): string {
  assertValidProviderId(provider)
  if (!externalId) {
    throw new TaskValidationError(
      `Cannot build a scoped id for provider "${provider}" without an external id`,
      { provider }
    )
  }
  return `${provider}${SEPARATOR}${externalId}`
}

/**
 * Splits a scoped ID on its **first** `:` into provider and external ID, so
 * external IDs may themselves contain `:`.
 *
 * @throws {TaskValidationError} when the ID is not of the form `<provider>:<externalId>`
 */
export function parseScopedId(id: string): ScopedId {
  const index = id.indexOf(SEPARATOR)
  if (index <= 0 || index === id.length - 1) {
    throw new TaskValidationError(
      `Invalid scoped id "${id}": expected "<provider>${SEPARATOR}<externalId>"`
    )
  }
  return {
    provider: id.slice(0, index),
    externalId: id.slice(index + 1),
  }
}
