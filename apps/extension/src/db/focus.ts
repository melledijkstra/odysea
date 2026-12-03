import { IndexedDBRepository } from './repository'

const DB_NAME = 'focus' as const

export type FocusSession = {
  id: number
  topic?: string
  startDateTime: Date
  endDateTime: Date
  // in minutes
  totalDuration: number
  habitId?: number
  taskId?: string
  tags?: string[]
}

export const focusRepository = new IndexedDBRepository(DB_NAME)
