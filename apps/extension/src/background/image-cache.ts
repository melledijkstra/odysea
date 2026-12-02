import { trimWebCache } from '@melledijkstra/storage'
import { seconds, weeks } from '@melledijkstra/toolbox'

const CACHE_NAME = 'image-cache'
const MAX_ENTRIES = 20 // max number of images
const MAX_AGE_SECONDS = weeks(1) / seconds(1) // 7 days

export async function trimCache(): Promise<void> {
  await trimWebCache(CACHE_NAME, {
    maxEntries: MAX_ENTRIES,
    maxAgeSeconds: MAX_AGE_SECONDS,
  })
}
