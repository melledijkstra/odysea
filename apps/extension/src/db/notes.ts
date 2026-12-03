import { IndexedDBRepository } from './repository'

export const DB_NAME = 'notes' as const

export type Note = {
  id: number
  title: string
  text: string
  createdAt: Date
  updatedAt: Date
}

export const notesRepository = new IndexedDBRepository(DB_NAME, {
  timestamps: true,
})
