import type {
  CreateFocusSessionInput,
  FocusSession,
  UpdateFocusSessionInput,
} from '@melledijkstra/api/schemas'
import type { FocusSessionRow, FocusSessionWriteRow } from '../types.ts'

function parseTagsColumn(raw: string | null): string[] | undefined {
  if (raw === null) {
    return undefined
  }
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) {
    return undefined
  }
  return parsed.filter((item): item is string => typeof item === 'string')
}

export function toFocusSessionDto(row: FocusSessionRow): FocusSession {
  const dto: FocusSession = {
    id: row.id,
    startDateTime: row.start_date_time,
    endDateTime: row.end_date_time,
    totalDuration: row.total_duration,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }

  if (row.topic !== null) {
    dto.topic = row.topic
  }
  if (row.habit_id !== null) {
    dto.habitId = row.habit_id
  }
  if (row.task_id !== null) {
    dto.taskId = row.task_id
  }

  const tags = parseTagsColumn(row.tags)
  if (tags !== undefined) {
    dto.tags = tags
  }

  return dto
}

export function toFocusSessionWriteRow(
  input: CreateFocusSessionInput | UpdateFocusSessionInput
): FocusSessionWriteRow {
  return {
    topic: input.topic ?? null,
    start_date_time: input.startDateTime,
    end_date_time: input.endDateTime,
    total_duration: input.totalDuration,
    habit_id: input.habitId ?? null,
    task_id: input.taskId ?? null,
    tags: input.tags !== undefined ? JSON.stringify(input.tags) : null,
  }
}
