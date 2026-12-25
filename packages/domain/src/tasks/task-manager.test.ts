import { MemoryCache } from '@melledijkstra/storage'
import {
  TaskAuthError,
  TaskCapabilityError,
  TaskManager,
  TaskNotFoundError,
  TaskProviderError,
  TaskValidationError,
  type CreateTaskInput,
  type TaskDomainError,
  type TaskManagerOptions,
  type TaskQueryFilter,
  type UpdateTaskInput,
} from '.'
import {
  createGithubProvider,
  createGoogleProvider,
  createOdyseaProvider,
  FakeTaskProvider,
} from './fixtures'

type ErrorClass = abstract new (...args: never[]) => TaskDomainError

const GITHUB_REPO = 'github:repo/octo-org/example-repo'

function setup(options?: TaskManagerOptions) {
  const odysea = createOdyseaProvider()
  const google = createGoogleProvider()
  const github = createGithubProvider()
  const manager = new TaskManager(options)
  manager.registerProvider(odysea)
  manager.registerProvider(google)
  manager.registerProvider(github)
  return { manager, odysea, google, github }
}

function ids(items: { id: string }[]): string[] {
  return items.map((item) => item.id)
}

describe('TaskManager', () => {
  describe('provider registry', () => {
    it('exposes registered providers and their capabilities', () => {
      const { manager, github } = setup()

      expect(manager.getProviders().map((p) => p.id)).toEqual([
        'odysea',
        'google',
        'github',
      ])
      expect(manager.getProvider('github')).toBe(github)
      expect(manager.getCapabilities('github')?.supportsHardDelete).toBe(false)
      expect(manager.getProvider('unknown')).toBeUndefined()
      expect(manager.getCapabilities('unknown')).toBeUndefined()
    })

    it('rejects registering the same provider id twice', () => {
      const { manager } = setup()

      expect(() => manager.registerProvider(createOdyseaProvider())).toThrow(
        TaskValidationError
      )
    })

    it('rejects provider ids that would break scoped ids', () => {
      const manager = new TaskManager()

      expect(() =>
        manager.registerProvider(new FakeTaskProvider({ id: 'bad:id' }))
      ).toThrow(TaskValidationError)
    })
  })

  describe('listCollections', () => {
    it('aggregates collections from every provider', async () => {
      const { manager } = setup()

      const result = await manager.listCollections()

      expect(ids(result.items)).toEqual([
        'odysea:inbox',
        'odysea:locked',
        'google:list-a',
        'github:repo/octo-org/example-repo',
        'github:view/assigned',
      ])
      expect(result.failures).toEqual([])
    })

    it('only queries the requested providers', async () => {
      const { manager, odysea } = setup()
      const spy = vi.spyOn(odysea, 'listCollections')

      const result = await manager.listCollections({ providers: ['google'] })

      expect(ids(result.items)).toEqual(['google:list-a'])
      expect(spy).not.toHaveBeenCalled()
    })

    it('returns healthy providers alongside typed failures', async () => {
      const { manager, google, github } = setup()
      google.failure = new Error('network down')
      github.failure = new TaskAuthError('GitHub login required')

      const result = await manager.listCollections()

      expect(ids(result.items)).toEqual(['odysea:inbox', 'odysea:locked'])
      expect(result.failures).toHaveLength(2)
      const [googleFailure, githubFailure] = result.failures
      expect(googleFailure.provider).toBe('google')
      expect(googleFailure.error).toBeInstanceOf(TaskProviderError)
      expect(googleFailure.error.message).toBe('network down')
      expect(googleFailure.error.provider).toBe('google')
      expect(githubFailure.provider).toBe('github')
      expect(githubFailure.error).toBeInstanceOf(TaskAuthError)
      expect(githubFailure.error.code).toBe('AUTH_REQUIRED')
    })

    it('reports requested providers that are not registered as failures', async () => {
      const { manager } = setup()

      const result = await manager.listCollections({
        providers: ['odysea', 'unknown'],
      })

      expect(ids(result.items)).toEqual(['odysea:inbox', 'odysea:locked'])
      expect(result.failures).toHaveLength(1)
      expect(result.failures[0].provider).toBe('unknown')
      expect(result.failures[0].error).toBeInstanceOf(TaskNotFoundError)
    })
  })

  describe('listTasks', () => {
    it('sorts open tasks by due date, then priority, then most recently updated', async () => {
      const { manager } = setup()

      const result = await manager.listTasks()

      expect(ids(result.items)).toEqual([
        'google:list-a/task-1',
        'odysea:2',
        'odysea:1',
        'odysea:4',
        'github:octo-org/example-repo#1',
        'google:list-a/task-2',
      ])
      expect(result.failures).toEqual([])
    })

    it('includes completed tasks when asked', async () => {
      const { manager } = setup()

      const result = await manager.listTasks({ includeCompleted: true })

      expect(ids(result.items)).toContain('odysea:3')
      expect(result.items).toHaveLength(7)
    })

    it('treats an empty statuses list as no status filter', async () => {
      const { manager } = setup()

      const result = await manager.listTasks({ statuses: [] })

      expect(result.items).toHaveLength(6)
      expect(ids(result.items)).not.toContain('odysea:3')
    })

    it.each<[string, TaskQueryFilter, string[]]>([
      ['statuses', { statuses: ['in_progress'] }, ['odysea:2']],
      ['completed statuses', { statuses: ['done'] }, ['odysea:3']],
      [
        'providers',
        { providers: ['github'] },
        ['github:octo-org/example-repo#1'],
      ],
      ['a single tag', { tags: ['home'] }, ['odysea:1', 'odysea:4']],
      ['every tag', { tags: ['work', 'writing'] }, ['odysea:2']],
      [
        'dueBefore',
        { dueBefore: '2030-01-06T00:00:00.000Z' },
        ['google:list-a/task-1'],
      ],
      [
        'dueAfter',
        { dueAfter: '2030-01-06T00:00:00.000Z' },
        ['odysea:2', 'odysea:1'],
      ],
      ['a case-insensitive title search', { search: 'PLANTS' }, ['odysea:1']],
      ['a description search', { search: 'balcony' }, ['odysea:1']],
    ])('filters by %s', async (_, filter, expected) => {
      const { manager } = setup()

      const result = await manager.listTasks(filter)

      expect(ids(result.items)).toEqual(expected)
    })

    it('only asks the owning provider for a collection', async () => {
      const { manager, odysea, google } = setup()
      const odyseaSpy = vi.spyOn(odysea, 'listTasks')
      const googleSpy = vi.spyOn(google, 'listTasks')

      const result = await manager.listTasks({ collectionId: 'odysea:locked' })

      expect(ids(result.items)).toEqual(['odysea:4'])
      expect(odyseaSpy).toHaveBeenCalledWith({
        collectionExternalId: 'locked',
        includeCompleted: false,
      })
      expect(googleSpy).not.toHaveBeenCalled()
    })

    it('rejects a malformed collection id', async () => {
      const { manager } = setup()

      await expect(
        manager.listTasks({ collectionId: 'no-provider' })
      ).rejects.toThrow(TaskValidationError)
    })

    it('returns healthy providers alongside typed failures', async () => {
      const { manager, odysea } = setup()
      odysea.failure = new TaskAuthError('Odysea login required')

      const result = await manager.listTasks()

      expect(result.items.every((task) => task.provider !== 'odysea')).toBe(
        true
      )
      expect(result.items.length).toBeGreaterThan(0)
      expect(result.failures).toHaveLength(1)
      expect(result.failures[0].provider).toBe('odysea')
      expect(result.failures[0].error).toBeInstanceOf(TaskAuthError)
    })
  })

  describe('createTask', () => {
    it('creates the task in the collection of the owning provider', async () => {
      const { manager, odysea } = setup()
      const spy = vi.spyOn(odysea, 'createTask')

      const task = await manager.createTask({
        collectionId: 'odysea:inbox',
        title: 'Feed the example cat',
        priority: 'high',
        parentId: 'odysea:1',
      })

      expect(task).toMatchObject({
        id: 'odysea:new-1',
        collectionId: 'odysea:inbox',
        title: 'Feed the example cat',
        priority: 'high',
        parentId: 'odysea:1',
      })
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'odysea:inbox' }),
        {
          title: 'Feed the example cat',
          priority: 'high',
          parentExternalId: '1',
        }
      )
    })

    it.each<[string, CreateTaskInput]>([
      [
        'an unsupported status',
        { collectionId: GITHUB_REPO, title: 'x', status: 'in_progress' },
      ],
      [
        'priorities',
        { collectionId: GITHUB_REPO, title: 'x', priority: 'low' },
      ],
      [
        'due dates',
        {
          collectionId: GITHUB_REPO,
          title: 'x',
          dueAt: '2030-01-01T00:00:00.000Z',
        },
      ],
      [
        'subtasks',
        { collectionId: GITHUB_REPO, title: 'x', parentId: 'github:1' },
      ],
      ['tags', { collectionId: 'google:list-a', title: 'x', tags: ['home'] }],
      [
        'creating in a read-only collection',
        { collectionId: 'github:view/assigned', title: 'x' },
      ],
    ])('rejects %s without calling the provider', async (_, input) => {
      const { manager, github, google } = setup()
      const githubSpy = vi.spyOn(github, 'createTask')
      const googleSpy = vi.spyOn(google, 'createTask')

      await expect(manager.createTask(input)).rejects.toThrow(
        TaskCapabilityError
      )
      expect(githubSpy).not.toHaveBeenCalled()
      expect(googleSpy).not.toHaveBeenCalled()
    })

    it.each<[string, CreateTaskInput, ErrorClass]>([
      [
        'a blank title',
        { collectionId: 'odysea:inbox', title: '   ' },
        TaskValidationError,
      ],
      [
        'a malformed collection id',
        { collectionId: 'inbox', title: 'x' },
        TaskValidationError,
      ],
      [
        'a parent from another provider',
        { collectionId: 'odysea:inbox', title: 'x', parentId: 'google:1' },
        TaskValidationError,
      ],
      [
        'an unknown collection',
        { collectionId: 'odysea:missing', title: 'x' },
        TaskNotFoundError,
      ],
      [
        'an unregistered provider',
        { collectionId: 'unknown:inbox', title: 'x' },
        TaskNotFoundError,
      ],
    ])('rejects %s', async (_, input, errorClass) => {
      const { manager, odysea } = setup()
      const spy = vi.spyOn(odysea, 'createTask')

      await expect(manager.createTask(input)).rejects.toThrow(errorClass)
      expect(spy).not.toHaveBeenCalled()
    })

    it('wraps unexpected provider errors in a TaskProviderError', async () => {
      const { manager, odysea } = setup()
      vi.spyOn(odysea, 'createTask').mockRejectedValue(new Error('HTTP 500'))

      const error = await manager
        .createTask({ collectionId: 'odysea:inbox', title: 'x' })
        .catch((reason: unknown) => reason)

      expect(error).toBeInstanceOf(TaskProviderError)
      expect(error).toMatchObject({ provider: 'odysea', message: 'HTTP 500' })
    })
  })

  describe('updateTask', () => {
    it('updates a task through the owning provider', async () => {
      const { manager } = setup()

      const task = await manager.updateTask('github:octo-org/example-repo#1', {
        status: 'done',
      })

      expect(task).toMatchObject({
        id: 'github:octo-org/example-repo#1',
        status: 'done',
      })
    })

    it.each<[string, string, UpdateTaskInput]>([
      [
        'an unsupported status',
        'github:octo-org/example-repo#1',
        { status: 'in_progress' },
      ],
      ['unsupported priorities', 'google:list-a/task-1', { priority: 'high' }],
      [
        'clearing unsupported due dates',
        'github:octo-org/example-repo#1',
        { dueAt: null },
      ],
    ])('rejects %s without calling the provider', async (_, id, input) => {
      const { manager, github, google } = setup()
      const githubSpy = vi.spyOn(github, 'updateTask')
      const googleSpy = vi.spyOn(google, 'updateTask')

      await expect(manager.updateTask(id, input)).rejects.toThrow(
        TaskCapabilityError
      )
      expect(githubSpy).not.toHaveBeenCalled()
      expect(googleSpy).not.toHaveBeenCalled()
    })

    it('rejects a blank title', async () => {
      const { manager } = setup()

      await expect(
        manager.updateTask('odysea:1', { title: '' })
      ).rejects.toThrow(TaskValidationError)
    })
  })

  describe('deleteTask', () => {
    it('deletes a task when the provider supports hard deletes', async () => {
      const { manager } = setup()

      await manager.deleteTask('odysea:1')

      const result = await manager.listTasks({ providers: ['odysea'] })
      expect(ids(result.items)).not.toContain('odysea:1')
    })

    it('rejects hard deletes on providers without support', async () => {
      const { manager, github } = setup()
      const spy = vi.spyOn(github, 'deleteTask')

      await expect(
        manager.deleteTask('github:octo-org/example-repo#1')
      ).rejects.toThrow(TaskCapabilityError)
      expect(spy).not.toHaveBeenCalled()
    })

    it('passes through domain errors from the provider', async () => {
      const { manager } = setup()

      await expect(manager.deleteTask('odysea:missing')).rejects.toThrow(
        TaskNotFoundError
      )
    })
  })

  describe('collections', () => {
    it('creates, renames and deletes collections on supporting providers', async () => {
      const { manager } = setup()

      const created = await manager.createCollection('odysea', {
        title: 'Errands',
      })
      const renamed = await manager.updateCollection(created.id, {
        title: 'Weekend errands',
      })
      const afterUpdate = await manager.listCollections({
        providers: ['odysea'],
      })
      await manager.deleteCollection(created.id)
      const afterDelete = await manager.listCollections({
        providers: ['odysea'],
      })

      expect(renamed.title).toBe('Weekend errands')
      expect(ids(afterUpdate.items)).toContain(created.id)
      expect(ids(afterDelete.items)).not.toContain(created.id)
    })

    it('rejects collection CRUD on providers without support', async () => {
      const { manager, github } = setup()
      const spy = vi.spyOn(github, 'createCollection')

      await expect(
        manager.createCollection('github', { title: 'x' })
      ).rejects.toThrow(TaskCapabilityError)
      await expect(
        manager.updateCollection(GITHUB_REPO, { title: 'x' })
      ).rejects.toThrow(TaskCapabilityError)
      await expect(manager.deleteCollection(GITHUB_REPO)).rejects.toThrow(
        TaskCapabilityError
      )
      expect(spy).not.toHaveBeenCalled()
    })

    it('rejects deleting a collection marked as not deletable', async () => {
      const { manager, odysea } = setup()
      const spy = vi.spyOn(odysea, 'deleteCollection')

      await expect(manager.deleteCollection('odysea:locked')).rejects.toThrow(
        TaskCapabilityError
      )
      expect(spy).not.toHaveBeenCalled()
    })

    it('rejects a blank collection title', async () => {
      const { manager } = setup()

      await expect(
        manager.createCollection('odysea', { title: ' ' })
      ).rejects.toThrow(TaskValidationError)
    })
  })

  describe('caching', () => {
    const TTL_MS = 60_000

    function setupCached() {
      const storage = new MemoryCache()
      const context = setup({ cache: { storage, ttlMs: TTL_MS } })
      return {
        ...context,
        storage,
        odyseaTasks: vi.spyOn(context.odysea, 'listTasks'),
        googleTasks: vi.spyOn(context.google, 'listTasks'),
        odyseaCollections: vi.spyOn(context.odysea, 'listCollections'),
      }
    }

    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('serves repeated reads from the cache within the TTL', async () => {
      const { manager, odyseaTasks, odyseaCollections } = setupCached()

      const first = await manager.listTasks()
      const second = await manager.listTasks()
      await manager.listCollections()
      await manager.listCollections()

      expect(ids(second.items)).toEqual(ids(first.items))
      expect(odyseaTasks).toHaveBeenCalledTimes(1)
      expect(odyseaCollections).toHaveBeenCalledTimes(1)
    })

    it('refetches once the TTL has expired', async () => {
      const { manager, odyseaTasks } = setupCached()

      await manager.listTasks()
      vi.advanceTimersByTime(TTL_MS + 1)
      await manager.listTasks()

      expect(odyseaTasks).toHaveBeenCalledTimes(2)
    })

    it('invalidates only the mutated provider after a write', async () => {
      const { manager, odyseaTasks, googleTasks } = setupCached()

      await manager.listTasks()
      await manager.updateTask('odysea:1', { status: 'done' })
      const result = await manager.listTasks({ includeCompleted: true })

      expect(result.items.find((task) => task.id === 'odysea:1')?.status).toBe(
        'done'
      )
      expect(odyseaTasks).toHaveBeenCalledTimes(2)
      // includeCompleted is a different provider query, so google is asked again
      // for that variant only; the open-tasks variant stays cached
      await manager.listTasks()
      expect(googleTasks).toHaveBeenCalledTimes(2)
    })

    it('reuses cached collections when validating task creation', async () => {
      const { manager, odyseaCollections } = setupCached()

      await manager.listCollections()
      await manager.createTask({ collectionId: 'odysea:inbox', title: 'x' })

      expect(odyseaCollections).toHaveBeenCalledTimes(1)
    })

    it('does not cache failures', async () => {
      const { manager, odysea } = setupCached()
      odysea.failure = new Error('temporarily offline')

      const failed = await manager.listTasks()
      odysea.failure = undefined
      const recovered = await manager.listTasks()

      expect(failed.failures).toHaveLength(1)
      expect(recovered.failures).toEqual([])
      expect(ids(recovered.items)).toContain('odysea:1')
    })

    it('can be invalidated manually', async () => {
      const { manager, odyseaTasks, googleTasks } = setupCached()

      await manager.listTasks()
      await manager.invalidateCache('odysea')
      await manager.listTasks()
      await manager.invalidateCache()
      await manager.listTasks()

      expect(odyseaTasks).toHaveBeenCalledTimes(3)
      expect(googleTasks).toHaveBeenCalledTimes(2)
    })

    it('still completes a write when cache invalidation fails', async () => {
      const { manager, storage } = setupCached()
      vi.spyOn(storage, 'keys').mockRejectedValue(new Error('storage offline'))
      vi.spyOn(console, 'warn').mockImplementation(() => {})

      const task = await manager.updateTask('odysea:1', { status: 'done' })

      expect(task.status).toBe('done')
    })
  })
})
