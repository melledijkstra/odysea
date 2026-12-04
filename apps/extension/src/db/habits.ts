import { IndexedDBRepository } from './repository'

const DB_NAME = 'habits' as const

export type Habit = {
  id: number
  name: string
  color: string
  goal: number
  step: number
  unit: string
  createdAt: Date
  updatedAt: Date
}

export const habitsRepository = new IndexedDBRepository(DB_NAME, {
  timestamps: true,
})
