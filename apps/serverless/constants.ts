export const UNSPLASH_URL = 'https://api.unsplash.com/photos/random'
export const EXTENSION_ID = 'kaeibbjbbioodhkpgclmhdhnoggcikhi'
export const ALLOWED_ORIGIN = `chrome-extension://${EXTENSION_ID}`
export const ALLOWED_QUERY_PARAMS: readonly string[] = [
  'query',
  'collections',
  'topics',
  'username',
  'content_filter',
  'featured',
]
