import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import { GooglePhotosApiClient } from './photos'
import { GOOGLE_MEDIA_ITEM_FIXTURE } from '../../fixtures/google'
import { createMockResponse } from '../../test-utils'

describe('GooglePhotosApiClient', () => {
  let fetchSpy: MockInstance

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches media items and exports photo types', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({ data: { mediaItems: [GOOGLE_MEDIA_ITEM_FIXTURE] } })
    )

    const client = new GooglePhotosApiClient('photos-token')
    const result = await client.fetchPhotos()

    expect(result).toEqual([GOOGLE_MEDIA_ITEM_FIXTURE])
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://photoslibrary.googleapis.com/v1/mediaItems',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer photos-token',
        }),
      })
    )
  })
})
