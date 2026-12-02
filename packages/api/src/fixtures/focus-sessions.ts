import type {
  CreateFocusSessionInput,
  FocusSession,
  UpdateFocusSessionInput,
} from '../schemas'

export const MINIMAL_CREATE_FOCUS_SESSION_INPUT: CreateFocusSessionInput = {
  startDateTime: '2026-05-01T09:00:00.000Z',
  endDateTime: '2026-05-01T09:25:00.000Z',
  totalDuration: 25,
}

export const FULL_CREATE_FOCUS_SESSION_INPUT: CreateFocusSessionInput = {
  topic: 'Deep work sprint',
  startDateTime: '2026-05-01T10:00:00.000Z',
  endDateTime: '2026-05-01T10:45:00.000Z',
  totalDuration: 45,
  habitId: 3,
  taskId: 'task-101',
  tags: ['focus', 'engineering'],
}

export const OFFSET_DATETIME_CREATE_INPUT: CreateFocusSessionInput = {
  topic: 'Timezone offset session',
  startDateTime: '2026-05-01T11:00:00+02:00',
  endDateTime: '2026-05-01T11:30:00+02:00',
  totalDuration: 30,
}

export const WHITESPACE_FIELDS_CREATE_INPUT: CreateFocusSessionInput = {
  topic: '  Trimmed topic  ',
  startDateTime: '2026-05-01T12:00:00.000Z',
  endDateTime: '2026-05-01T12:25:00.000Z',
  totalDuration: 25,
  taskId: '  task-202  ',
  tags: ['  alpha  ', '  beta  '],
}

export const UPDATED_FOCUS_SESSION_INPUT: UpdateFocusSessionInput = {
  topic: 'Updated focus session',
  startDateTime: '2026-05-01T13:00:00.000Z',
  endDateTime: '2026-05-01T13:50:00.000Z',
  totalDuration: 50,
  habitId: 4,
  taskId: 'task-303',
  tags: ['review'],
}

export const SAMPLE_FOCUS_SESSION: FocusSession = {
  id: 1,
  ...FULL_CREATE_FOCUS_SESSION_INPUT,
  createdAt: '2026-05-01T10:45:00.000Z',
  updatedAt: '2026-05-01T10:45:00.000Z',
}

export const UPDATED_FOCUS_SESSION: FocusSession = {
  id: 1,
  ...UPDATED_FOCUS_SESSION_INPUT,
  createdAt: '2026-05-01T10:45:00.000Z',
  updatedAt: '2026-05-01T14:00:00.000Z',
}

export const INVALID_ID_PARAMS: ReadonlyArray<{
  label: string
  value: unknown
}> = [
  { label: 'zero', value: { id: '0' } },
  { label: 'negative integer', value: { id: '-5' } },
  { label: 'alphabetic string', value: { id: 'abc' } },
  { label: 'alphanumeric string', value: { id: '12abc' } },
  { label: 'decimal number', value: { id: '12.5' } },
  { label: 'empty string', value: { id: '' } },
  { label: 'unsafe integer', value: { id: '99999999999999999999' } },
  { label: 'numeric value instead of string', value: { id: 1 } },
]

export const INVALID_CREATE_FOCUS_SESSION_INPUTS: ReadonlyArray<{
  label: string
  input: unknown
}> = [
  { label: 'empty object', input: {} },
  {
    label: 'endDateTime before startDateTime',
    input: {
      startDateTime: '2026-05-01T10:00:00.000Z',
      endDateTime: '2026-05-01T09:59:59.000Z',
      totalDuration: 25,
    },
  },
  {
    label: 'non-ISO startDateTime',
    input: {
      startDateTime: '2026-05-01 10:00:00',
      endDateTime: '2026-05-01T10:25:00.000Z',
      totalDuration: 25,
    },
  },
  {
    label: 'zero totalDuration',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      totalDuration: 0,
    },
  },
  {
    label: 'negative totalDuration',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      totalDuration: -10,
    },
  },
  {
    label: 'fractional totalDuration',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      totalDuration: 12.5,
    },
  },
  {
    label: 'whitespace-only topic',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      topic: '   ',
    },
  },
  {
    label: 'non-positive habitId',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      habitId: 0,
    },
  },
  {
    label: 'whitespace-only taskId',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      taskId: '   ',
    },
  },
  {
    label: 'tags containing blank entry',
    input: {
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      tags: ['valid', '   '],
    },
  },
]

export const VALIDATION_ERROR_BODY = {
  error: 'Invalid request body',
  details: [
    {
      path: ['totalDuration'],
      message: 'Too small: expected number to be >0',
    },
  ],
}
