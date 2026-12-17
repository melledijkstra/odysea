import { formatScopedId } from '../scoped-id'
import type { Task, TaskCollection, TaskProviderId } from '../types'
import {
  FakeTaskProvider,
  FULL_CAPABILITIES,
  LIMITED_CAPABILITIES,
} from './fake-provider'

export function buildCollection(
  provider: TaskProviderId,
  externalId: string,
  overrides: Partial<TaskCollection> = {}
): TaskCollection {
  return {
    id: formatScopedId(provider, externalId),
    externalId,
    provider,
    title: `Collection ${externalId}`,
    kind: 'list',
    canCreateTask: true,
    ...overrides,
  }
}

export function buildTask(
  provider: TaskProviderId,
  externalId: string,
  collectionExternalId: string,
  overrides: Partial<Task> = {}
): Task {
  return {
    id: formatScopedId(provider, externalId),
    externalId,
    provider,
    collectionId: formatScopedId(provider, collectionExternalId),
    title: `Task ${externalId}`,
    status: 'todo',
    tags: [],
    ...overrides,
  }
}

/** Odysea-like provider supporting every capability */
export function createOdyseaProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'odysea',
    capabilities: FULL_CAPABILITIES,
    collections: [
      buildCollection('odysea', 'inbox', { title: 'Inbox', isDefault: true }),
      buildCollection('odysea', 'locked', {
        title: 'Archive',
        canCreateTask: false,
        canDelete: false,
      }),
    ],
    tasks: [
      buildTask('odysea', '1', 'inbox', {
        title: 'Water the plants',
        description: 'Living room and balcony',
        priority: 'low',
        dueAt: '2030-01-10T09:00:00.000Z',
        tags: ['home'],
      }),
      buildTask('odysea', '2', 'inbox', {
        title: 'Write example report',
        status: 'in_progress',
        priority: 'urgent',
        dueAt: '2030-01-10T09:00:00.000Z',
        tags: ['work', 'writing'],
      }),
      buildTask('odysea', '3', 'inbox', {
        title: 'Buy groceries',
        status: 'done',
        completedAt: '2030-01-01T12:00:00.000Z',
      }),
      buildTask('odysea', '4', 'locked', {
        title: 'Plan a trip',
        priority: 'high',
        updatedAt: '2030-01-02T08:00:00.000Z',
        tags: ['home'],
      }),
    ],
  })
}

/** Google-like provider: due dates & subtasks, but no priorities or tags */
export function createGoogleProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'google',
    capabilities: {
      ...FULL_CAPABILITIES,
      supportedStatuses: ['todo', 'done'],
      supportsPriority: false,
      supportsTags: false,
    },
    collections: [
      buildCollection('google', 'list-a', {
        title: 'My Tasks',
        isDefault: true,
      }),
    ],
    tasks: [
      buildTask('google', 'list-a/task-1', 'list-a', {
        title: 'Call the dentist',
        dueAt: '2030-01-05T00:00:00.000Z',
      }),
      buildTask('google', 'list-a/task-2', 'list-a', {
        title: 'Renew placeholder passport',
        updatedAt: '2030-01-03T08:00:00.000Z',
      }),
    ],
  })
}

/** GitHub-like provider: open/closed issues in repositories plus smart views */
export function createGithubProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'github',
    capabilities: LIMITED_CAPABILITIES,
    collections: [
      buildCollection('github', 'repo/octo-org/example-repo', {
        title: 'octo-org/example-repo',
        kind: 'repository',
      }),
      buildCollection('github', 'view/assigned', {
        title: 'Assigned to me',
        kind: 'smart_view',
        canCreateTask: false,
      }),
    ],
    tasks: [
      buildTask(
        'github',
        'octo-org/example-repo#1',
        'repo/octo-org/example-repo',
        {
          title: 'Fix flaky example test',
          updatedAt: '2030-01-04T08:00:00.000Z',
          tags: ['bug'],
        }
      ),
    ],
  })
}
