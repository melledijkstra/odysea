import type { Account } from '../services/google/account'
import {
  VideoProcessingStatus,
  type MediaItem,
} from '../services/google/photos'

export const GOOGLE_ACCOUNT_FIXTURE: Account = {
  name: 'Jane Doe',
  picture: 'https://example.com/avatar.png',
  email: 'jane.doe@example.com',
  given_name: 'Jane',
  family_name: 'Doe',
}

export const GOOGLE_MEDIA_ITEM_FIXTURE: MediaItem = {
  id: 'media-1',
  description: 'Sample sunset video',
  productUrl: 'https://photos.google.com/media-1',
  baseUrl: 'https://example.com/media-1',
  mimeType: 'video/mp4',
  mediaMetadata: {
    creationTime: '2026-01-01T00:00:00Z',
    width: '1920',
    height: '1080',
    video: {
      cameraMake: 'ExampleCam',
      cameraModel: 'Model X',
      fps: 60,
      status: VideoProcessingStatus.READY,
    },
  },
  contributorInfo: {
    profilePictureBaseUrl: 'https://example.com/pic.jpg',
    displayName: 'Jane Doe',
  },
  filename: 'sunset.mp4',
}
