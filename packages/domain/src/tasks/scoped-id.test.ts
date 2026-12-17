import { formatScopedId, parseScopedId, TaskValidationError } from '.'

describe('scoped IDs', () => {
  it.each([
    ['odysea:12', 'odysea', '12'],
    ['google:listId/taskId', 'google', 'listId/taskId'],
    ['github:owner/repo#42', 'github', 'owner/repo#42'],
    ['github:view/assigned', 'github', 'view/assigned'],
    ['github:repo/owner/repo', 'github', 'repo/owner/repo'],
    ['github:weird:id:with:colons', 'github', 'weird:id:with:colons'],
  ])(
    'parses %s by splitting on the first colon',
    (id, provider, externalId) => {
      expect(parseScopedId(id)).toEqual({ provider, externalId })
    }
  )

  it('formats a provider and external ID into a scoped ID', () => {
    expect(formatScopedId('github', 'owner/repo#42')).toBe(
      'github:owner/repo#42'
    )
  })

  it('round-trips external IDs that contain colons', () => {
    const id = formatScopedId('google', 'list:1/task:2')
    expect(parseScopedId(id)).toEqual({
      provider: 'google',
      externalId: 'list:1/task:2',
    })
  })

  it.each(['', 'odysea', ':12', 'odysea:'])(
    'rejects malformed scoped ID %j with a validation error',
    (id) => {
      expect(() => parseScopedId(id)).toThrow(TaskValidationError)
    }
  )

  it.each([
    ['', '12'],
    ['bad:provider', '12'],
    ['odysea', ''],
  ])(
    'refuses to format provider %j with external ID %j',
    (provider, externalId) => {
      expect(() => formatScopedId(provider, externalId)).toThrow(
        TaskValidationError
      )
    }
  )
})
