import { describe, it, expect } from 'vitest'
import { BaseMusicController } from './BaseMusicController'
import { defaultTrack } from '@/fixtures/musicplayer/tracks'
import { playbackState } from '@/fixtures/musicplayer/state'
import type {
  PaginatedResult,
  PlaybackState,
  Playlist,
  Track,
} from 'MusicPlayer'

class TestMusicController extends BaseMusicController {
  playItem(): void {}
  async getPlaylistItems(): Promise<PaginatedResult<Track>> {
    return {
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
      next: null,
      hasMore: false,
    }
  }
  async getPlaylists(): Promise<PaginatedResult<Playlist>> {
    return {
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
      next: null,
      hasMore: false,
    }
  }
  next(): void {}
  previous(): void {}
  initialize = undefined
  activateDevice = undefined
  switchRepeatMode = undefined
  async getPlaybackState(): Promise<PlaybackState> {
    return this.state.playback
  }
  toggleShuffle(): void {}
}

function createController(overrides: Partial<PlaybackState> = {}) {
  const playback: PlaybackState = {
    ...playbackState,
    ...overrides,
  }
  return new TestMusicController({ playback })
}

describe('BaseMusicController.seek', () => {
  it('clamps negative positions to 0', async () => {
    const controller = createController()
    await controller.seek(-5000)
    expect(controller.state.playback.position_ms).toBe(0)
  })

  it('clamps positions exceeding currentItem.duration_ms to duration_ms', async () => {
    const controller = createController()
    await controller.seek(defaultTrack.duration_ms + 10000)
    expect(controller.state.playback.position_ms).toBe(defaultTrack.duration_ms)
  })

  it('sets valid positions within track bounds', async () => {
    const controller = createController()
    await controller.seek(45000)
    expect(controller.state.playback.position_ms).toBe(45000)
  })

  it('clamps negative positions to 0 when no currentItem is loaded', async () => {
    const controller = createController({ currentItem: undefined })
    await controller.seek(-100)
    expect(controller.state.playback.position_ms).toBe(0)
  })
})
