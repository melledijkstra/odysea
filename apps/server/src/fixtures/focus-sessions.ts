export const VALID_SESSION_PAYLOAD = {
  duration: 25,
  task: 'Write integration tests',
}

export const UPDATED_SESSION_PAYLOAD = {
  duration: 50,
  task: 'Refactor API routes',
}

export const WHITESPACE_TASK_PAYLOAD = {
  duration: 15,
  task: '  Review pull request  ',
}

export const SESSION_WITH_ARRAY_ID_PAYLOAD = {
  id: ['1', '2'],
  duration: 30,
  task: 'Verify POST ignores body id',
}

export const INVALID_SESSION_PAYLOADS: ReadonlyArray<{
  label: string
  body: unknown
}> = [
  { label: 'array body', body: ['invalid'] },
  { label: 'empty object', body: {} },
  { label: 'missing duration', body: { task: 'Sample task' } },
  { label: 'zero duration', body: { duration: 0, task: 'Sample task' } },
  { label: 'negative duration', body: { duration: -10, task: 'Sample task' } },
  {
    label: 'non-integer duration',
    body: { duration: 12.5, task: 'Sample task' },
  },
  { label: 'string duration', body: { duration: '25', task: 'Sample task' } },
  { label: 'missing task', body: { duration: 25 } },
  { label: 'empty task', body: { duration: 25, task: '' } },
  { label: 'whitespace-only task', body: { duration: 25, task: '   ' } },
  { label: 'non-string task', body: { duration: 25, task: 123 } },
]

export const INVALID_SESSION_IDS = ['abc', '12abc', '0', '-5'] as const

export const STALE_TIMESTAMP = '2020-01-01 00:00:00'
