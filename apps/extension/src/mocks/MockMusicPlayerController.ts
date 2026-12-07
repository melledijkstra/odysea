import type { MusicPlayerState } from '@/components/musicplayer/state.svelte'
import { BaseMusicController } from '@/controllers/BaseMusicController'
import { playlists } from '@/fixtures/musicplayer/playlists'
import { tracks } from '@/fixtures/musicplayer/tracks'
import type {
  Album,
  PageParams,
  PaginatedResult,
  PlaybackState,
  Playlist,
  Track,
} from 'MusicPlayer'

export class MockMusicPlayerController extends BaseMusicController {
  constructor(public state: MusicPlayerState) {
    super(state)
  }

  hasTabLockAcquired(): boolean {
    return true
  }

  async initialize(): Promise<void> {
    console.log('MockMusicPlayerController initialized')
  }

  async getPlaylistItems(
    _playlist: Playlist,
    options?: PageParams
  ): Promise<PaginatedResult<Track>> {
    await this.delay(500)
    const offset = options?.offset ?? 0
    const limit = options?.limit ?? 100
    const items = tracks.slice(offset, offset + limit)
    const hasMore = offset + items.length < tracks.length
    return {
      items,
      total: tracks.length,
      limit,
      offset,
      next: hasMore ? `mock://tracks?offset=${offset + limit}` : null,
      hasMore,
    }
  }

  async activateDevice?(): Promise<void> {
    throw new Error('Method not implemented.')
  }

  async playItem(item: Track | Playlist | Album): Promise<void> {
    if (item.type === 'track') {
      this.state.playback.currentItem = item
    }

    this.state.playback.position_ms = 0

    if (!this.state.playback.isPlaying) {
      this.state.playback.isPlaying = true
      this.setupPlaybackLoop()
    }
  }

  async delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, ms)
    })
  }

  async getPlaylists(options?: PageParams): Promise<PaginatedResult<Playlist>> {
    await this.delay(1000)
    const offset = options?.offset ?? 0
    const limit = options?.limit ?? 20
    const items = playlists.slice(offset, offset + limit)
    const hasMore = offset + items.length < playlists.length
    return {
      items,
      total: playlists.length,
      limit,
      offset,
      next: hasMore ? `mock://playlists?offset=${offset + limit}` : null,
      hasMore,
    }
  }

  next(): void {
    throw new Error('Method not implemented.')
  }

  previous(): void {
    throw new Error('Method not implemented.')
  }

  async getPlaybackState(): Promise<PlaybackState> {
    return this.state.playback
  }

  async setVolume(volume: number): Promise<void> {
    this.state.playback.volume = Math.max(0, Math.min(100, volume)) // Ensure volume is between 0 and 100
  }

  async toggleShuffle(enabled?: boolean): Promise<void> {
    this.state.playback.shuffle = enabled ?? !this.state.playback.shuffle
  }

  async switchRepeatMode(repeatMode: number | string): Promise<void> {
    this.state.playback.repeatMode =
      typeof repeatMode === 'number' ? repeatMode : 0
  }
}
