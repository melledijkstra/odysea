import { TaskAuthError } from '../errors'
import type { Task, TaskCollection } from '../types'
import {
  FakeTaskProvider,
  FULL_CAPABILITIES,
  READ_ONLY_COLLECTIONS_CAPABILITIES,
} from './fake-provider'

export const ALPHA_COLLECTIONS: TaskCollection[] = [
  {
    id: 'alpha:inbox',
    externalId: 'inbox',
    provider: 'alpha',
    title: 'Inbox',
    kind: 'list',
    isDefault: true,
    canCreateTask: true,
    canDelete: false,
    updatedAt: '2026-04-01T08:00:00.000Z',
  },
  {
    id: 'alpha:projects',
    externalId: 'projects',
    provider: 'alpha',
    title: 'Sample Projects',
    description: 'Dummy project tasks',
    kind: 'list',
    canCreateTask: true,
    canDelete: true,
    updatedAt: '2026-04-02T09:00:00.000Z',
  },
]

export const ALPHA_TASKS: Task[] = [
  {
    id: 'alpha:1',
    externalId: '1',
    provider: 'alpha',
    collectionId: 'alpha:inbox',
    title: 'Prepare sprint demo',
    description: 'Walk through placeholder prototype',
    status: 'todo',
    priority: 'high',
    dueAt: '2026-04-12T10:00:00.000Z',
    tags: ['Work', 'Demo'],
    createdAt: '2026-04-01T08:00:00.000Z',
    updatedAt: '2026-04-05T10:00:00.000Z',
  },
  {
    id: 'alpha:2',
    externalId: '2',
    provider: 'alpha',
    collectionId: 'alpha:inbox',
    title: 'Renew library card',
    status: 'in_progress',
    priority: 'urgent',
    dueAt: '2026-04-10T09:00:00.000Z',
    tags: ['personal'],
    createdAt: '2026-04-01T09:00:00.000Z',
    updatedAt: '2026-04-06T09:00:00.000Z',
  },
  {
    id: 'alpha:3',
    externalId: '3',
    provider: 'alpha',
    collectionId: 'alpha:projects',
    title: 'Archive old drafts',
    status: 'done',
    priority: 'low',
    dueAt: '2026-04-09T12:00:00.000Z',
    tags: ['cleanup'],
    createdAt: '2026-03-20T09:00:00.000Z',
    updatedAt: '2026-04-08T14:00:00.000Z',
    completedAt: '2026-04-08T14:00:00.000Z',
  },
  {
    id: 'alpha:4',
    externalId: '4',
    provider: 'alpha',
    collectionId: 'alpha:projects',
    title: 'Draft roadmap notes',
    status: 'todo',
    priority: 'medium',
    tags: ['work', 'planning'],
    createdAt: '2026-04-03T11:00:00.000Z',
    updatedAt: '2026-04-09T16:00:00.000Z',
  },
]

export const BETA_COLLECTIONS: TaskCollection[] = [
  {
    id: 'beta:view/assigned',
    externalId: 'view/assigned',
    provider: 'beta',
    title: 'Assigned to me',
    kind: 'smart_view',
    canCreateTask: false,
    canDelete: false,
  },
  {
    id: 'beta:repo/acme/example-app',
    externalId: 'repo/acme/example-app',
    provider: 'beta',
    title: 'acme/example-app',
    kind: 'repository',
    canCreateTask: true,
    canDelete: false,
    externalUrl: 'https://example.com/acme/example-app',
  },
]

export const BETA_TASKS: Task[] = [
  {
    id: 'beta:acme/example-app#14',
    externalId: 'acme/example-app#14',
    provider: 'beta',
    collectionId: 'beta:repo/acme/example-app',
    title: 'Fix search debounce in example widget',
    description: 'Avoid redundant queries while typing',
    status: 'todo',
    tags: ['bug', 'work'],
    externalUrl: 'https://example.com/acme/example-app/issues/14',
    createdAt: '2026-04-04T10:00:00.000Z',
    updatedAt: '2026-04-10T08:00:00.000Z',
  },
  {
    id: 'beta:acme/example-app#15',
    externalId: 'acme/example-app#15',
    provider: 'beta',
    collectionId: 'beta:repo/acme/example-app',
    title: 'Drop legacy mock adapter',
    status: 'cancelled',
    tags: ['cleanup'],
    externalUrl: 'https://example.com/acme/example-app/issues/15',
    createdAt: '2026-04-01T10:00:00.000Z',
    updatedAt: '2026-04-07T10:00:00.000Z',
  },
]

export function createAlphaProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'alpha',
    capabilities: { ...FULL_CAPABILITIES },
    collections: ALPHA_COLLECTIONS,
    tasks: ALPHA_TASKS,
  })
}

export function createBetaProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'beta',
    capabilities: { ...READ_ONLY_COLLECTIONS_CAPABILITIES },
    collections: BETA_COLLECTIONS,
    tasks: BETA_TASKS,
  })
}

export const SORT_ORDER_TASKS: Task[] = [
  {
    id: 'sort:no-due-low-old',
    externalId: 'no-due-low-old',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'No due low old',
    status: 'todo',
    priority: 'low',
    tags: [],
    updatedAt: '2026-04-01T10:00:00.000Z',
  },
  {
    id: 'sort:no-due-low-new',
    externalId: 'no-due-low-new',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'No due low new',
    status: 'todo',
    priority: 'low',
    tags: [],
    updatedAt: '2026-04-05T10:00:00.000Z',
  },
  {
    id: 'sort:no-due-none',
    externalId: 'no-due-none',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'No due no priority',
    status: 'todo',
    tags: [],
    updatedAt: '2026-04-09T10:00:00.000Z',
  },
  {
    id: 'sort:same-due-medium',
    externalId: 'same-due-medium',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'Same due medium',
    status: 'todo',
    priority: 'medium',
    dueAt: '2026-04-15T10:00:00.000Z',
    tags: [],
    updatedAt: '2026-04-09T10:00:00.000Z',
  },
  {
    id: 'sort:same-due-urgent',
    externalId: 'same-due-urgent',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'Same due urgent',
    status: 'todo',
    priority: 'urgent',
    dueAt: '2026-04-15T10:00:00.000Z',
    tags: [],
    updatedAt: '2026-04-01T10:00:00.000Z',
  },
  {
    id: 'sort:earliest-due',
    externalId: 'earliest-due',
    provider: 'sort',
    collectionId: 'sort:inbox',
    title: 'Earliest due',
    status: 'todo',
    priority: 'low',
    dueAt: '2026-04-11T08:00:00.000Z',
    tags: [],
    updatedAt: '2026-04-01T10:00:00.000Z',
  },
]

export function createSortOrderProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'sort',
    capabilities: { ...FULL_CAPABILITIES },
    tasks: SORT_ORDER_TASKS,
  })
}

export function createMinimalProvider(): FakeTaskProvider {
  return new FakeTaskProvider({
    id: 'minimal',
    capabilities: {
      supportedStatuses: ['todo', 'done'],
      supportsCollectionsCrud: false,
      supportsDescription: false,
      supportsPriority: false,
      supportsDueDate: false,
      supportsTags: false,
      supportsSubtasks: false,
      supportsHardDelete: false,
    },
    collections: [
      {
        id: 'minimal:default',
        externalId: 'default',
        provider: 'minimal',
        title: 'Default List',
        kind: 'list',
        isDefault: true,
        canCreateTask: true,
        canDelete: false,
      },
    ],
    tasks: [
      {
        id: 'minimal:1',
        externalId: '1',
        provider: 'minimal',
        collectionId: 'minimal:default',
        title: 'Plain task',
        status: 'todo',
        tags: [],
      },
    ],
  })
}

export function createDisconnectedProvider(id = 'gamma'): FakeTaskProvider {
  return new FakeTaskProvider({
    id,
    capabilities: { ...FULL_CAPABILITIES },
    failures: {
      listCollections: new TaskAuthError('Provider authentication required', {
        provider: id,
      }),
      listTasks: new TaskAuthError('Provider authentication required', {
        provider: id,
      }),
    },
  })
}
