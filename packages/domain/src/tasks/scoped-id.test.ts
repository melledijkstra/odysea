import { describe, expect, it } from 'vitest'
import {
  formatScopedId,
  parseScopedId,
  TaskAuthError,
  TaskCapabilityError,
  TaskDomainError,
  TaskNotFoundError,
  TaskProviderError,
  TaskValidationError,
} from './index'

describe('scoped IDs', () => {
  it('formats and parses simple and compound external IDs by splitting on the first colon', () => {
    const cases = [
      { provider: 'odysea', externalId: '12', scoped: 'odysea:12' },
      {
        provider: 'google',
        externalId: 'list-1/task-99',
        scoped: 'google:list-1/task-99',
      },
      {
        provider: 'github',
        externalId: 'acme/demo-repo#42',
        scoped: 'github:acme/demo-repo#42',
      },
      {
        provider: 'github',
        externalId: 'view/assigned',
        scoped: 'github:view/assigned',
      },
      {
        provider: 'github',
        externalId: 'repo/acme/demo-repo',
        scoped: 'github:repo/acme/demo-repo',
      },
      {
        provider: 'custom',
        externalId: 'ns:sub:item-7',
        scoped: 'custom:ns:sub:item-7',
      },
    ]

    for (const entry of cases) {
      expect(formatScopedId(entry.provider, entry.externalId)).toBe(
        entry.scoped
      )
      expect(parseScopedId(entry.scoped)).toEqual({
        provider: entry.provider,
        externalId: entry.externalId,
      })
    }
  })

  it('throws TaskValidationError for malformed scoped IDs', () => {
    for (const invalid of [
      '',
      'no-separator',
      ':missing-provider',
      'odysea:',
      '   :12',
      'odysea:   ',
    ]) {
      expect(() => parseScopedId(invalid)).toThrow(TaskValidationError)
    }
  })

  it('throws TaskValidationError when formatting with invalid provider or externalId', () => {
    expect(() => formatScopedId('', '12')).toThrow(TaskValidationError)
    expect(() => formatScopedId('   ', '12')).toThrow(TaskValidationError)
    expect(() => formatScopedId('bad:provider', '12')).toThrow(
      TaskValidationError
    )
    expect(() => formatScopedId('odysea', '')).toThrow(TaskValidationError)
    expect(() => formatScopedId('odysea', '   ')).toThrow(TaskValidationError)
  })
})

describe('TaskDomainError hierarchy', () => {
  it('constructs typed subclasses with expected codes, names, and cause chaining', () => {
    const rootCause = new Error('upstream boom')

    const authErr = new TaskAuthError('Sign in required', {
      provider: 'google',
      cause: rootCause,
    })
    expect(authErr).toBeInstanceOf(Error)
    expect(authErr).toBeInstanceOf(TaskDomainError)
    expect(authErr.name).toBe('TaskAuthError')
    expect(authErr.code).toBe('AUTH_REQUIRED')
    expect(authErr.provider).toBe('google')
    expect(authErr.cause).toBe(rootCause)

    const capErr = new TaskCapabilityError('Hard delete unsupported', {
      provider: 'github',
      capability: 'supportsHardDelete',
    })
    expect(capErr).toBeInstanceOf(TaskDomainError)
    expect(capErr.name).toBe('TaskCapabilityError')
    expect(capErr.code).toBe('UNSUPPORTED_CAPABILITY')
    expect(capErr.capability).toBe('supportsHardDelete')

    const notFoundErr = new TaskNotFoundError('Task not found', {
      provider: 'odysea',
      resourceId: 'odysea:404',
    })
    expect(notFoundErr).toBeInstanceOf(TaskDomainError)
    expect(notFoundErr.name).toBe('TaskNotFoundError')
    expect(notFoundErr.code).toBe('NOT_FOUND')
    expect(notFoundErr.resourceId).toBe('odysea:404')

    const validationErr = new TaskValidationError('Title is required', {
      field: 'title',
    })
    expect(validationErr).toBeInstanceOf(TaskDomainError)
    expect(validationErr.name).toBe('TaskValidationError')
    expect(validationErr.code).toBe('VALIDATION_ERROR')
    expect(validationErr.field).toBe('title')

    const providerErr = new TaskProviderError('Upstream timeout', {
      provider: 'github',
      status: 503,
      cause: rootCause,
    })
    expect(providerErr).toBeInstanceOf(TaskDomainError)
    expect(providerErr.name).toBe('TaskProviderError')
    expect(providerErr.code).toBe('PROVIDER_ERROR')
    expect(providerErr.status).toBe(503)
    expect(providerErr.cause).toBe(rootCause)
  })
})
