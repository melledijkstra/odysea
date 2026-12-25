import type { Task, TaskPriority, TaskQueryFilter, TaskStatus } from './types'

const COMPLETED_STATUSES: ReadonlySet<TaskStatus> = new Set([
  'done',
  'cancelled',
])

/** `done` and `cancelled` count as completed */
export function isCompletedStatus(status: TaskStatus): boolean {
  return COMPLETED_STATUSES.has(status)
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
}
const NO_PRIORITY_RANK = Object.keys(PRIORITY_RANK).length

/** Parses an ISO 8601 timestamp, treating missing or invalid values as `undefined` */
function toTime(value: string | undefined): number | undefined {
  if (value === undefined) return undefined
  const time = Date.parse(value)
  return Number.isNaN(time) ? undefined : time
}

/** Orders defined values with `compare`, and puts `undefined` values last */
function compareDefinedFirst(
  a: number | undefined,
  b: number | undefined,
  compare: (a: number, b: number) => number
): number {
  if (a === undefined && b === undefined) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  return compare(a, b)
}

/** `statuses` only filters when non-empty; an empty list counts as unset */
function requestedStatuses(filter: TaskQueryFilter): TaskStatus[] | undefined {
  return filter.statuses?.length ? filter.statuses : undefined
}

/** Whether providers must return `done` / `cancelled` tasks to satisfy the filter */
export function needsCompletedTasks(filter: TaskQueryFilter): boolean {
  const statuses = requestedStatuses(filter)
  if (statuses) {
    return statuses.some(isCompletedStatus)
  }
  return filter.includeCompleted ?? false
}

export function matchesFilter(task: Task, filter: TaskQueryFilter): boolean {
  const statuses = requestedStatuses(filter)
  const statusMatches = statuses
    ? statuses.includes(task.status)
    : (filter.includeCompleted ?? false) || !isCompletedStatus(task.status)
  if (!statusMatches) return false

  if (filter.tags && !filter.tags.every((tag) => task.tags.includes(tag))) {
    return false
  }

  if (filter.dueBefore !== undefined || filter.dueAfter !== undefined) {
    const due = toTime(task.dueAt)
    if (due === undefined) return false
    const before = toTime(filter.dueBefore)
    const after = toTime(filter.dueAfter)
    if (before !== undefined && due > before) return false
    if (after !== undefined && due < after) return false
  }

  const search = filter.search?.trim().toLowerCase()
  if (search) {
    const haystack = `${task.title}\n${task.description ?? ''}`.toLowerCase()
    if (!haystack.includes(search)) return false
  }

  return true
}

/**
 * Deterministic task ordering: due date ascending (undated last), then
 * priority (urgent first, unprioritised last), then `updatedAt` descending,
 * then scoped ID as a stable tie-breaker.
 */
export function compareTasks(a: Task, b: Task): number {
  return (
    compareDefinedFirst(toTime(a.dueAt), toTime(b.dueAt), (x, y) => x - y) ||
    rankPriority(a) - rankPriority(b) ||
    compareDefinedFirst(
      toTime(a.updatedAt),
      toTime(b.updatedAt),
      (x, y) => y - x
    ) ||
    compareIds(a.id, b.id)
  )
}

function rankPriority(task: Task): number {
  return task.priority ? PRIORITY_RANK[task.priority] : NO_PRIORITY_RANK
}

function compareIds(a: string, b: string): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}
