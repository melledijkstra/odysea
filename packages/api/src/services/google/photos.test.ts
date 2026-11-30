import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import {
  GooglePhotosApiClient,
  VideoProcessingStatus,
  type MediaItem,
} from './photos'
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
    const mediaItem: MediaItem = {
      id: 'media-1',
      description: 'Sunset',
      productUrl: 'https://photos.google.com/media-1',
      baseUrl: 'https://lh3.googleusercontent.com/media-1',
      mimeType: 'video/mp4',
      mediaMetadata: {
        creationTime: '2026-01-01T00:00:00Z',
        width: '1920',
        height: '1080',
        video: {
          cameraMake: 'Sony',
          cameraModel: 'A7',
          fps: 60,
          status: VideoProcessingStatus.READY,
        },
      },
      contributorInfo: {
        profilePictureBaseUrl: 'https://example.com/pic.jpg',
        displayName: 'Melle',
      },
      filename: 'sunset.mp4',
    }
    fetchSpy.mockResolvedValue(
      createMockResponse({ data: { mediaItems: [mediaItem] } })
    )

    const client = new GooglePhotosApiClient('photos-token')
    const result = await client.fetchPhotos()

    expect(result).toEqual([mediaItem])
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
