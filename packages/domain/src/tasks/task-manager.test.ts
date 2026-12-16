import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryCache } from '@melledijkstra/storage'
import {
  type CreateTaskInput,
  TaskAuthError,
  TaskCapabilityError,
  TaskManager,
  TaskNotFoundError,
  TaskProviderError,
  TaskValidationError,
  type UpdateTaskInput,
} from './index'
import {
  createAlphaProvider,
  createBetaProvider,
  createDisconnectedProvider,
  createMinimalProvider,
  createSortOrderProvider,
} from './fixtures/tasks'
import { FakeTaskProvider } from './fixtures/fake-provider'

describe('TaskManager — provider registry & listCollections', () => {
  it('registers providers, exposes lookup/capabilities, and rejects duplicate IDs', () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({ providers: [alpha] })

    manager.registerProvider(beta)

    expect(manager.getProviders().map((p) => p.id)).toEqual(['alpha', 'beta'])
    expect(manager.getProvider('alpha')).toBe(alpha)
    expect(manager.getProvider('missing')).toBeUndefined()
    expect(manager.getCapabilities('beta')).toEqual(beta.capabilities)
    expect(manager.getCapabilities('missing')).toBeUndefined()

    expect(() => manager.registerProvider(createAlphaProvider())).toThrow(
      TaskValidationError
    )
  })

  it('aggregates collections concurrently across healthy providers while isolating failures', async () => {
    const alpha = createAlphaProvider()
    const gamma = createDisconnectedProvider('gamma')
    const broken = new FakeTaskProvider({
      id: 'delta',
      failures: { listCollections: new Error('network down') },
    })

    const manager = new TaskManager({ providers: [alpha, gamma, broken] })
    const result = await manager.listCollections()

    expect(result.items.map((c) => c.id)).toEqual([
      'alpha:inbox',
      'alpha:projects',
    ])
    expect(result.failures).toHaveLength(2)
    expect(result.failures[0].provider).toBe('gamma')
    expect(result.failures[0].error).toBeInstanceOf(TaskAuthError)
    expect(result.failures[0].error.code).toBe('AUTH_REQUIRED')
    expect(result.failures[1].provider).toBe('delta')
    expect(result.failures[1].error).toBeInstanceOf(TaskProviderError)
    expect(result.failures[1].error.code).toBe('PROVIDER_ERROR')
  })

  it('filters listCollections by requested provider IDs', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({ providers: [alpha, beta] })

    const result = await manager.listCollections({ providers: ['beta'] })

    expect(result.failures).toEqual([])
    expect(result.items.map((c) => c.id)).toEqual([
      'beta:view/assigned',
      'beta:repo/acme/example-app',
    ])
    expect(alpha.calls.listCollections).toBe(0)
    expect(beta.calls.listCollections).toBe(1)
  })
})

describe('TaskManager — listTasks aggregation, filtering & sorting', () => {
  it('aggregates tasks concurrently, isolates provider failures, and excludes completed/cancelled by default', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const gamma = createDisconnectedProvider('gamma')
    const manager = new TaskManager({ providers: [alpha, beta, gamma] })

    const result = await manager.listTasks()

    expect(result.failures).toHaveLength(1)
    expect(result.failures[0].provider).toBe('gamma')
    expect(result.failures[0].error).toBeInstanceOf(TaskAuthError)

    // Expected order: dueAt asc (alpha:2 Apr 10, alpha:1 Apr 12), then undated by priority/updatedAt desc
    // alpha:4 has priority 'medium' (no dueAt), beta#14 has no priority (no dueAt)
    expect(result.items.map((t) => t.id)).toEqual([
      'alpha:2',
      'alpha:1',
      'alpha:4',
      'beta:acme/example-app#14',
    ])
  })

  it('includes completed and cancelled tasks when includeCompleted is true or statuses explicitly requests them', async () => {
    const manager = new TaskManager({
      providers: [createAlphaProvider(), createBetaProvider()],
    })

    const all = await manager.listTasks({ includeCompleted: true })
    expect(all.items.map((t) => t.id)).toContain('alpha:3')
    expect(all.items.map((t) => t.id)).toContain('beta:acme/example-app#15')

    const onlyDone = await manager.listTasks({ statuses: ['done'] })
    expect(onlyDone.items.map((t) => t.id)).toEqual(['alpha:3'])
  })

  it('filters by collectionId (routing only to that provider), providers, tags, due range, and case-insensitive search', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({ providers: [alpha, beta] })

    const byCollection = await manager.listTasks({
      collectionId: 'beta:repo/acme/example-app',
    })
    expect(byCollection.items.map((t) => t.id)).toEqual([
      'beta:acme/example-app#14',
    ])
    expect(alpha.calls.listTasks).toBe(0)
    expect(beta.calls.listTasks).toBe(1)

    // Smart views return tasks whose collectionId is their owning repository/list
    const bySmartView = await manager.listTasks({
      collectionId: 'beta:view/assigned',
    })
    expect(bySmartView.items.map((t) => t.id)).toEqual([
      'beta:acme/example-app#14',
    ])

    const byTags = await manager.listTasks({ tags: ['WORK'] })
    expect(byTags.items.map((t) => t.id)).toEqual([
      'alpha:1',
      'alpha:4',
      'beta:acme/example-app#14',
    ])

    const byDueRange = await manager.listTasks({
      dueAfter: '2026-04-10T00:00:00.000Z',
      dueBefore: '2026-04-11T23:59:59.999Z',
    })
    expect(byDueRange.items.map((t) => t.id)).toEqual(['alpha:2'])

    const bySearch = await manager.listTasks({ search: 'PROTOTYPE' })
    expect(bySearch.items.map((t) => t.id)).toEqual(['alpha:1'])

    const byProvider = await manager.listTasks({ providers: ['alpha'] })
    expect(byProvider.items.every((t) => t.provider === 'alpha')).toBe(true)
  })

  it('sorts deterministically by dueAt ascending, then priority, then updatedAt descending', async () => {
    const manager = new TaskManager({
      providers: [createSortOrderProvider()],
    })

    const result = await manager.listTasks()

    expect(result.items.map((t) => t.id)).toEqual([
      'sort:earliest-due',
      'sort:same-due-urgent',
      'sort:same-due-medium',
      'sort:no-due-low-new',
      'sort:no-due-low-old',
      'sort:no-due-none',
    ])
  })

  it('throws TaskValidationError for malformed filter values (collectionId, dueBefore, dueAfter)', async () => {
    const manager = new TaskManager({ providers: [createAlphaProvider()] })

    await expect(
      manager.listTasks({ collectionId: 'invalid-no-colon' })
    ).rejects.toThrow(TaskValidationError)
    await expect(
      manager.listTasks({ dueBefore: 'not-a-date' })
    ).rejects.toThrow(TaskValidationError)
    await expect(manager.listTasks({ dueAfter: 'not-a-date' })).rejects.toThrow(
      TaskValidationError
    )
  })
})

describe('TaskManager — mutations, scoped routing & capability validation', () => {
  it('routes getTask by scoped ID and throws TaskNotFoundError for unknown providers', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({ providers: [alpha, beta] })

    const task = await manager.getTask('beta:acme/example-app#14')
    expect(task.title).toBe('Fix search debounce in example widget')
    expect(alpha.calls.getTask).toBe(0)
    expect(beta.calls.getTask).toBe(1)

    await expect(manager.getTask('unknown:1')).rejects.toThrow(
      TaskNotFoundError
    )
    await expect(manager.getTask('bad-id')).rejects.toThrow(TaskValidationError)
  })

  it('creates tasks in writable collections and blocks unsupported capabilities or read-only collections upfront', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const minimal = createMinimalProvider()
    const manager = new TaskManager({ providers: [alpha, beta, minimal] })

    const createdAlpha = await manager.createTask({
      collectionId: 'alpha:inbox',
      title: 'Review pull request',
      priority: 'high',
      dueAt: '2026-04-20T12:00:00.000Z',
      tags: ['review'],
      parentId: 'alpha:1',
    })
    expect(createdAlpha.provider).toBe('alpha')
    expect(createdAlpha.parentId).toBe('alpha:1')

    const createdBeta = await manager.createTask({
      collectionId: 'beta:repo/acme/example-app',
      title: 'Add docs page',
      tags: ['docs'],
    })
    expect(createdBeta.collectionId).toBe('beta:repo/acme/example-app')

    // Unsupported capability & non-writable collection checks throw without calling provider.createTask
    const betaCreateCallsBefore = beta.calls.createTask
    const unsupportedCreates: CreateTaskInput[] = [
      {
        collectionId: 'beta:repo/acme/example-app',
        title: 'Unsupported status',
        status: 'in_progress',
      },
      {
        collectionId: 'beta:repo/acme/example-app',
        title: 'Unsupported priority',
        priority: 'urgent',
      },
      {
        collectionId: 'beta:repo/acme/example-app',
        title: 'Unsupported due date',
        dueAt: '2026-04-20T12:00:00.000Z',
      },
      {
        collectionId: 'beta:repo/acme/example-app',
        title: 'Unsupported subtask',
        parentId: 'beta:acme/example-app#14',
      },
      {
        collectionId: 'beta:view/assigned',
        title: 'Read-only smart view',
      },
      {
        collectionId: 'minimal:default',
        title: 'Unsupported description',
        description: 'Not supported',
      },
      {
        collectionId: 'minimal:default',
        title: 'Unsupported tags',
        tags: ['label'],
      },
    ]
    for (const input of unsupportedCreates) {
      await expect(manager.createTask(input)).rejects.toThrow(
        TaskCapabilityError
      )
    }
    expect(beta.calls.createTask).toBe(betaCreateCallsBefore)
    expect(minimal.calls.createTask).toBe(0)

    // Validation errors for blank title or cross-provider parentId
    await expect(
      manager.createTask({ collectionId: 'alpha:inbox', title: '   ' })
    ).rejects.toThrow(TaskValidationError)
    await expect(
      manager.createTask({
        collectionId: 'alpha:inbox',
        title: 'Cross-provider parent',
        parentId: 'beta:acme/example-app#14',
      })
    ).rejects.toThrow(TaskValidationError)
  })

  it('validates updateTask and deleteTask against capabilities without calling the provider on rejection', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const minimal = createMinimalProvider()
    const manager = new TaskManager({ providers: [alpha, beta, minimal] })

    const updated = await manager.updateTask('alpha:1', {
      title: 'Prepare release demo',
      status: 'done',
    })
    expect(updated.title).toBe('Prepare release demo')
    expect(updated.status).toBe('done')

    const unsupportedUpdates: Array<{ id: string; patch: UpdateTaskInput }> = [
      { id: 'beta:acme/example-app#14', patch: { status: 'in_progress' } },
      { id: 'beta:acme/example-app#14', patch: { priority: 'high' } },
      {
        id: 'beta:acme/example-app#14',
        patch: { dueAt: '2026-05-01T00:00:00.000Z' },
      },
      { id: 'minimal:1', patch: { description: 'Unsupported notes' } },
      { id: 'minimal:1', patch: { tags: ['unsupported'] } },
    ]
    for (const { id, patch } of unsupportedUpdates) {
      await expect(manager.updateTask(id, patch)).rejects.toThrow(
        TaskCapabilityError
      )
    }
    expect(beta.calls.updateTask).toBe(0)
    expect(minimal.calls.updateTask).toBe(0)

    await expect(
      manager.updateTask('alpha:1', { title: '  ' })
    ).rejects.toThrow(TaskValidationError)

    await manager.deleteTask('alpha:1')
    expect(alpha.calls.deleteTask).toBe(1)

    await expect(
      manager.deleteTask('beta:acme/example-app#14')
    ).rejects.toThrow(TaskCapabilityError)
    expect(beta.calls.deleteTask).toBe(0)
  })

  it('supports collection CRUD when capable and enforces supportsCollectionsCrud and canDelete', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({ providers: [alpha, beta] })

    const created = await manager.createCollection('alpha', {
      title: 'Reading List',
    })
    expect(created.provider).toBe('alpha')
    expect(created.title).toBe('Reading List')

    const renamed = await manager.updateCollection(created.id, {
      title: 'Books & Articles',
    })
    expect(renamed.title).toBe('Books & Articles')

    await manager.deleteCollection(created.id)
    expect(alpha.calls.deleteCollection).toBe(1)

    // Protected collection (canDelete: false) cannot be deleted
    await expect(manager.deleteCollection('alpha:inbox')).rejects.toThrow(
      TaskCapabilityError
    )
    expect(alpha.calls.deleteCollection).toBe(1)

    // Provider with supportsCollectionsCrud: false throws without calling provider
    await expect(
      manager.createCollection('beta', { title: 'New Repo' })
    ).rejects.toThrow(TaskCapabilityError)
    await expect(
      manager.updateCollection('beta:repo/acme/example-app', {
        title: 'Renamed',
      })
    ).rejects.toThrow(TaskCapabilityError)
    await expect(
      manager.deleteCollection('beta:repo/acme/example-app')
    ).rejects.toThrow(TaskCapabilityError)
    expect(beta.calls.createCollection).toBe(0)
    expect(beta.calls.updateCollection).toBe(0)
    expect(beta.calls.deleteCollection).toBe(0)

    await expect(
      manager.createCollection('alpha', { title: '   ' })
    ).rejects.toThrow(TaskValidationError)
  })
})

describe('TaskManager — opt-in IStorage TTL caching & invalidation', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('caches listCollections and listTasks per provider within ttlMs and expires after ttlMs', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-10T10:00:00.000Z'))

    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const storage = new MemoryCache()
    const manager = new TaskManager({
      providers: [alpha, beta],
      cache: { storage, ttlMs: 5_000 },
    })

    await manager.listCollections()
    await manager.listCollections()
    expect(alpha.calls.listCollections).toBe(1)
    expect(beta.calls.listCollections).toBe(1)

    await manager.listTasks()
    await manager.listTasks({ search: 'demo' })
    await manager.listTasks({ dueBefore: '2026-04-12T23:59:59.999Z' })
    expect(alpha.calls.listTasks).toBe(1)
    expect(beta.calls.listTasks).toBe(1)

    // Advance past TTL -> cache expires and providers are called again
    vi.advanceTimersByTime(5_001)
    await manager.listTasks()
    await manager.listCollections()
    expect(alpha.calls.listTasks).toBe(2)
    expect(beta.calls.listTasks).toBe(2)
    expect(alpha.calls.listCollections).toBe(2)
  })

  it('does not cache failing providers so recovery succeeds immediately while healthy providers stay cached', async () => {
    const alpha = createAlphaProvider()
    const gamma = createDisconnectedProvider('gamma')
    const manager = new TaskManager({
      providers: [alpha, gamma],
      cache: { storage: new MemoryCache(), ttlMs: 60_000 },
    })

    const first = await manager.listTasks()
    expect(first.failures).toHaveLength(1)
    expect(alpha.calls.listTasks).toBe(1)
    expect(gamma.calls.listTasks).toBe(1)

    // Gamma reconnects (clears failure)
    gamma.setFailures({})
    const second = await manager.listTasks()
    expect(second.failures).toEqual([])
    expect(alpha.calls.listTasks).toBe(1) // served from cache
    expect(gamma.calls.listTasks).toBe(2) // retried because error was not cached
  })

  it('invalidates only the mutated provider cache on task and collection writes', async () => {
    const alpha = createAlphaProvider()
    const beta = createBetaProvider()
    const manager = new TaskManager({
      providers: [alpha, beta],
      cache: { storage: new MemoryCache(), ttlMs: 60_000 },
    })

    // Warm both providers
    await manager.listCollections()
    await manager.listTasks()
    expect(alpha.calls.listTasks).toBe(1)
    expect(beta.calls.listTasks).toBe(1)
    expect(alpha.calls.listCollections).toBe(1)

    // Task write on alpha invalidates alpha's tasks cache (not beta's)
    const created = await manager.createTask({
      collectionId: 'alpha:inbox',
      title: 'Freshly added task',
    })
    const afterCreate = await manager.listTasks()
    expect(afterCreate.items.some((t) => t.id === created.id)).toBe(true)
    expect(alpha.calls.listTasks).toBe(2)
    expect(beta.calls.listTasks).toBe(1)

    // Update invalidates alpha's tasks cache
    await manager.updateTask(created.id, { title: 'Updated title' })
    const afterUpdate = await manager.listTasks()
    expect(afterUpdate.items.find((t) => t.id === created.id)?.title).toBe(
      'Updated title'
    )
    expect(alpha.calls.listTasks).toBe(3)
    expect(beta.calls.listTasks).toBe(1)

    // Delete invalidates alpha's tasks cache
    await manager.deleteTask(created.id)
    const afterDelete = await manager.listTasks()
    expect(afterDelete.items.some((t) => t.id === created.id)).toBe(false)
    expect(alpha.calls.listTasks).toBe(4)

    // Collection write invalidates alpha's collection cache (not beta's)
    const newCol = await manager.createCollection('alpha', {
      title: 'Someday',
    })
    const colsAfterCreate = await manager.listCollections()
    expect(colsAfterCreate.items.some((c) => c.id === newCol.id)).toBe(true)
    expect(alpha.calls.listCollections).toBe(2)
    expect(beta.calls.listCollections).toBe(1)

    await manager.deleteCollection(newCol.id)
    const colsAfterDelete = await manager.listCollections()
    expect(colsAfterDelete.items.some((c) => c.id === newCol.id)).toBe(false)
    expect(alpha.calls.listCollections).toBe(3)
    expect(beta.calls.listCollections).toBe(1)

    // Manual invalidateCache clears all providers when called without arguments
    await manager.invalidateCache()
    await manager.listTasks()
    expect(alpha.calls.listTasks).toBe(5)
    expect(beta.calls.listTasks).toBe(2)
  })
})
