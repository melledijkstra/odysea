import { IndexedDBRepository } from './repository'

const DB_NAME = 'focus' as const

export const focusRepository = new IndexedDBRepository(DB_NAME)
