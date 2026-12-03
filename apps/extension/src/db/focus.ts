import type { FocusSession } from '@melledijkstra/api/schemas'
import { dbPromise, storeInDB } from '@/db'
import { Logger } from '@/logger'

const logger = new Logger('FocusDB')

export async function storeFocusSession(session: FocusSession) {
  logger.log('Storing focus session', session)
  await storeInDB('focus', session)
}

export async function getAllFocusSessions(): Promise<FocusSession[]> {
  const db = await dbPromise
  return await db.getAll('focus')
}
