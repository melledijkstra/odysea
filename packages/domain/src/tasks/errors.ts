import { getErrorMessage } from '@melledijkstra/toolbox'
import type { TaskProviderId } from './types'

export type TaskDomainErrorCode =
  | 'AUTH_REQUIRED'
  | 'UNSUPPORTED_CAPABILITY'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'PROVIDER_ERROR'

export interface TaskDomainErrorOptions {
  code: TaskDomainErrorCode
  provider?: TaskProviderId
  cause?: unknown
}

export interface TaskErrorContext {
  provider?: TaskProviderId
  cause?: unknown
}

export interface TaskCapabilityErrorOptions extends TaskErrorContext {
  capability?: string
}

export interface TaskNotFoundErrorOptions extends TaskErrorContext {
  resourceId?: string
}

export interface TaskValidationErrorOptions extends TaskErrorContext {
  field?: string
}

export interface TaskProviderErrorOptions extends TaskErrorContext {
  status?: number
}

export class TaskDomainError extends Error {
  readonly code: TaskDomainErrorCode
  readonly provider?: TaskProviderId

  constructor(message: string, options: TaskDomainErrorOptions) {
    super(
      message,
      options.cause !== undefined ? { cause: options.cause } : undefined
    )
    this.name = new.target.name
    this.code = options.code
    this.provider = options.provider
  }
}

export class TaskAuthError extends TaskDomainError {
  constructor(message: string, options: TaskErrorContext = {}) {
    super(message, { ...options, code: 'AUTH_REQUIRED' })
    this.name = 'TaskAuthError'
  }
}

export class TaskCapabilityError extends TaskDomainError {
  readonly capability?: string

  constructor(message: string, options: TaskCapabilityErrorOptions = {}) {
    super(message, { ...options, code: 'UNSUPPORTED_CAPABILITY' })
    this.name = 'TaskCapabilityError'
    this.capability = options.capability
  }
}

export class TaskNotFoundError extends TaskDomainError {
  readonly resourceId?: string

  constructor(message: string, options: TaskNotFoundErrorOptions = {}) {
    super(message, { ...options, code: 'NOT_FOUND' })
    this.name = 'TaskNotFoundError'
    this.resourceId = options.resourceId
  }
}

export class TaskValidationError extends TaskDomainError {
  readonly field?: string

  constructor(message: string, options: TaskValidationErrorOptions = {}) {
    super(message, { ...options, code: 'VALIDATION_ERROR' })
    this.name = 'TaskValidationError'
    this.field = options.field
  }
}

export class TaskProviderError extends TaskDomainError {
  readonly status?: number

  constructor(message: string, options: TaskProviderErrorOptions = {}) {
    super(message, { ...options, code: 'PROVIDER_ERROR' })
    this.name = 'TaskProviderError'
    this.status = options.status
  }
}

/**
 * Normalizes any unknown thrown value into a typed TaskDomainError,
 * preserving existing TaskDomainError subclasses as-is.
 */
export function normalizeTaskError(
  error: unknown,
  provider?: TaskProviderId
): TaskDomainError {
  if (error instanceof TaskDomainError) {
    return error
  }

  return new TaskProviderError(getErrorMessage(error), {
    provider,
    cause: error,
  })
}
