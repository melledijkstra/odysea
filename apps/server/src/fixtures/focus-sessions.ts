import type {
  CreateFocusSessionInput,
  UpdateFocusSessionInput,
} from '@melledijkstra/api/schemas'

export const VALID_SESSION_PAYLOAD: CreateFocusSessionInput = {
  topic: 'Write integration tests',
  startDateTime: '2026-05-01T09:00:00.000Z',
  endDateTime: '2026-05-01T09:25:00.000Z',
  totalDuration: 25,
  habitId: 2,
  taskId: 'task-101',
  tags: ['testing', 'backend'],
}

export const MINIMAL_SESSION_PAYLOAD: CreateFocusSessionInput = {
  startDateTime: '2026-05-01T10:00:00.000Z',
  endDateTime: '2026-05-01T10:15:00.000Z',
  totalDuration: 15,
}

export const UPDATED_SESSION_PAYLOAD: UpdateFocusSessionInput = {
  topic: 'Refactor API routes',
  startDateTime: '2026-05-01T11:00:00.000Z',
  endDateTime: '2026-05-01T11:50:00.000Z',
  totalDuration: 50,
  habitId: 5,
  taskId: 'task-202',
  tags: ['refactor'],
}

export const WHITESPACE_FIELDS_PAYLOAD: CreateFocusSessionInput = {
  topic: '  Review pull request  ',
  startDateTime: '2026-05-01T12:00:00.000Z',
  endDateTime: '2026-05-01T12:15:00.000Z',
  totalDuration: 15,
  taskId: '  task-303  ',
  tags: ['  review  ', '  ci  '],
}

export const SESSION_WITH_ARRAY_ID_PAYLOAD = {
  id: ['1', '2'],
  topic: 'Verify POST ignores body id',
  startDateTime: '2026-05-01T13:00:00.000Z',
  endDateTime: '2026-05-01T13:30:00.000Z',
  totalDuration: 30,
}

export const INVALID_SESSION_PAYLOADS: ReadonlyArray<{
  label: string
  body: unknown
}> = [
  { label: 'array body', body: ['invalid'] },
  { label: 'empty object', body: {} },
  {
    label: 'missing totalDuration',
    body: {
      startDateTime: '2026-05-01T09:00:00.000Z',
      endDateTime: '2026-05-01T09:25:00.000Z',
    },
  },
  {
    label: 'zero totalDuration',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      totalDuration: 0,
    },
  },
  {
    label: 'negative totalDuration',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      totalDuration: -10,
    },
  },
  {
    label: 'non-integer totalDuration',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      totalDuration: 12.5,
    },
  },
  {
    label: 'string totalDuration',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      totalDuration: '25',
    },
  },
  {
    label: 'endDateTime before startDateTime',
    body: {
      startDateTime: '2026-05-01T10:00:00.000Z',
      endDateTime: '2026-05-01T09:30:00.000Z',
      totalDuration: 30,
    },
  },
  {
    label: 'invalid ISO startDateTime',
    body: {
      startDateTime: '2026-05-01 10:00:00',
      endDateTime: '2026-05-01T10:30:00.000Z',
      totalDuration: 30,
    },
  },
  {
    label: 'empty topic',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      topic: '',
    },
  },
  {
    label: 'whitespace-only topic',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      topic: '   ',
    },
  },
  {
    label: 'non-positive habitId',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      habitId: 0,
    },
  },
  {
    label: 'whitespace-only taskId',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      taskId: '   ',
    },
  },
  {
    label: 'blank tag entry',
    body: {
      ...MINIMAL_SESSION_PAYLOAD,
      tags: ['focus', '   '],
    },
  },
]

export const INVALID_SESSION_IDS = ['abc', '12abc', '0', '-5'] as const

export const STALE_TIMESTAMP = '2020-01-01T00:00:00.000Z'
