import { TaskValidationError } from './errors'
import type {
  Task,
  TaskPriority,
  TaskProviderId,
  TaskQueryFilter,
} from './types'

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
}

const NO_PRIORITY_RANK = 4

export interface ParsedDateBounds {
  dueBeforeMs?: number
  dueAfterMs?: number
}

export function parseIsoDateOrThrow(
  value: string,
  field: string,
  provider?: TaskProviderId
): number {
  const ms = Date.parse(value)
  if (Number.isNaN(ms)) {
    throw new TaskValidationError(
      `Invalid ISO date for "${field}": "${value}"`,
      { provider, field }
    )
  }
  return ms
}

export function parseDateBounds(filter: TaskQueryFilter): ParsedDateBounds {
  const dueBeforeMs =
    filter.dueBefore !== undefined
      ? parseIsoDateOrThrow(filter.dueBefore, 'dueBefore')
      : undefined
  const dueAfterMs =
    filter.dueAfter !== undefined
      ? parseIsoDateOrThrow(filter.dueAfter, 'dueAfter')
      : undefined
  return { dueBeforeMs, dueAfterMs }
}

function parseOptionalTimestamp(value?: string): number | undefined {
  if (!value) {
    return undefined
  }
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? undefined : ms
}

function matchesTaskFilter(
  task: Task,
  filter: TaskQueryFilter,
  bounds: ParsedDateBounds
): boolean {
  if (filter.statuses && filter.statuses.length > 0) {
    if (!filter.statuses.includes(task.status)) {
      return false
    }
  } else if (
    !filter.includeCompleted &&
    (task.status === 'done' || task.status === 'cancelled')
  ) {
    return false
  }

  if (filter.tags && filter.tags.length > 0) {
    const taskTagsLower = new Set(task.tags.map((tag) => tag.toLowerCase()))
    const hasAllTags = filter.tags.every((tag) =>
      taskTagsLower.has(tag.toLowerCase())
    )
    if (!hasAllTags) {
      return false
    }
  }

  if (bounds.dueBeforeMs !== undefined || bounds.dueAfterMs !== undefined) {
    const dueMs = parseOptionalTimestamp(task.dueAt)
    if (dueMs === undefined) {
      return false
    }
    if (bounds.dueBeforeMs !== undefined && dueMs > bounds.dueBeforeMs) {
      return false
    }
    if (bounds.dueAfterMs !== undefined && dueMs < bounds.dueAfterMs) {
      return false
    }
  }

  const trimmedSearch = filter.search?.trim().toLowerCase()
  if (trimmedSearch) {
    const inTitle = task.title.toLowerCase().includes(trimmedSearch)
    const inDescription = (task.description ?? '')
      .toLowerCase()
      .includes(trimmedSearch)
    const inTags = task.tags.some((tag) =>
      tag.toLowerCase().includes(trimmedSearch)
    )
    if (!inTitle && !inDescription && !inTags) {
      return false
    }
  }

  return true
}

function compareTasks(a: Task, b: Task): number {
  const aDue = parseOptionalTimestamp(a.dueAt) ?? Number.POSITIVE_INFINITY
  const bDue = parseOptionalTimestamp(b.dueAt) ?? Number.POSITIVE_INFINITY
  if (aDue !== bDue) {
    return aDue - bDue
  }

  const aPriority =
    a.priority !== undefined ? PRIORITY_RANK[a.priority] : NO_PRIORITY_RANK
  const bPriority =
    b.priority !== undefined ? PRIORITY_RANK[b.priority] : NO_PRIORITY_RANK
  if (aPriority !== bPriority) {
    return aPriority - bPriority
  }

  const aUpdated =
    parseOptionalTimestamp(a.updatedAt) ?? Number.NEGATIVE_INFINITY
  const bUpdated =
    parseOptionalTimestamp(b.updatedAt) ?? Number.NEGATIVE_INFINITY
  if (aUpdated !== bUpdated) {
    return bUpdated - aUpdated
  }

  return a.id.localeCompare(b.id)
}

export function filterAndSortTasks(
  tasks: readonly Task[],
  filter: TaskQueryFilter,
  bounds: ParsedDateBounds
): Task[] {
  return tasks
    .filter((task) => matchesTaskFilter(task, filter, bounds))
    .sort(compareTasks)
}
