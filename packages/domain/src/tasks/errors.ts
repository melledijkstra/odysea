import type { TaskProviderId } from './types'

export type TaskErrorCode =
  | 'AUTH_REQUIRED'
  | 'UNSUPPORTED_CAPABILITY'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'PROVIDER_ERROR'

export type TaskErrorOptions = {
  /** Provider the error originated from, when known */
  provider?: TaskProviderId
  cause?: unknown
}

/**
 * Base class of every error thrown by the tasks domain. Consumers can branch
 * on `code` (or `instanceof`) to decide how to surface the error, e.g. showing
 * a "connect account" prompt for `AUTH_REQUIRED`.
 */
export abstract class TaskDomainError extends Error {
  abstract readonly code: TaskErrorCode
  readonly provider?: TaskProviderId

  constructor(message: string, options: TaskErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.provider = options.provider
  }
}

/** The provider requires (re-)authentication before it can be used */
export class TaskAuthError extends TaskDomainError {
  override readonly name = 'TaskAuthError'
  readonly code = 'AUTH_REQUIRED'
}

/** The requested operation is not supported by the provider or collection */
export class TaskCapabilityError extends TaskDomainError {
  override readonly name = 'TaskCapabilityError'
  readonly code = 'UNSUPPORTED_CAPABILITY'
}

/** The referenced provider, collection or task does not exist */
export class TaskNotFoundError extends TaskDomainError {
  override readonly name = 'TaskNotFoundError'
  readonly code = 'NOT_FOUND'
}

/** The input is malformed (e.g. an invalid scoped ID or empty title) */
export class TaskValidationError extends TaskDomainError {
  override readonly name = 'TaskValidationError'
  readonly code = 'VALIDATION_ERROR'
}

/** The provider failed for an unexpected reason (network, API error, ...) */
export class TaskProviderError extends TaskDomainError {
  override readonly name = 'TaskProviderError'
  readonly code = 'PROVIDER_ERROR'
}
