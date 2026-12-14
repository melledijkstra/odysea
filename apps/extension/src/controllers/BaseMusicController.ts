import type { ILogger } from '@melledijkstra/toolbox'
import { Logger } from '@/logger'
import { playbackLoop } from '@melledijkstra/toolbox'
import type {
  Album,
  MusicPlayerInterface,
  PageParams,
  PaginatedResult,
  PlayContext,
  Playlist,
  PlaybackState,
  Track,
} from 'MusicPlayer'

export abstract class BaseMusicController
  implements MusicPlayerInterface, ILogger
{
  logger: Logger = new Logger('BaseMusicController')

  constructor(public state: { playback: PlaybackState }) {}

  protected cancelPlaybackLoop?: () => void

  abstract playItem(
    item: Track | Playlist | Album,
    context?: PlayContext
  ): Promise<void> | void
  abstract getPlaylistItems(
    playlist: Playlist,
    options?: PageParams
  ): Promise<PaginatedResult<Track>>
  abstract getPlaylists(
    options?: PageParams
  ): Promise<PaginatedResult<Playlist>>
  abstract next(): Promise<void> | void
  abstract previous(): Promise<void> | void
  abstract initialize?(): Promise<void>
  abstract activateDevice?(deviceId: string): Promise<void> | void
  abstract getPlaybackState(): Promise<PlaybackState>
  abstract toggleShuffle(enabled?: boolean): Promise<void> | void
  abstract switchRepeatMode?(repeatMode: string | number): Promise<void> | void

  protected trackEnded() {
    this.stopPlaybackLoop()
  }

  play(): Promise<void> | void {
    if (this.state.playback.isPlaying) {
      return
    }
    this.state.playback.isPlaying = true
    this.setupPlaybackLoop()
  }

  pause(): Promise<void> | void {
    if (!this.state.playback.isPlaying) {
      return
    }
    this.state.playback.isPlaying = false
    this.stopPlaybackLoop()
  }

  destroy(): void {
    this.stopPlaybackLoop()
  }

  setupPlaybackLoop(initialPos?: number) {
    if (this.cancelPlaybackLoop) {
      this.logger.log('Playback loop already set up, cancelling previous loop')
      this.cancelPlaybackLoop()
    }

    this.cancelPlaybackLoop = playbackLoop(
      () => this.updatePosition(),
      1000, // Update every second
      initialPos ?? this.state.playback.position_ms
    )
  }

  protected stopPlaybackLoop() {
    this.cancelPlaybackLoop?.()
    delete this.cancelPlaybackLoop
  }

  protected stop() {
    this.stopPlaybackLoop()
    delete this.state.playback.currentItem
    this.state.playback.isPlaying = false
    this.state.playback.position_ms = 0
  }

  protected updatePosition() {
    const newPos = this.state.playback.position_ms + 1000
    if (this.state.playback.currentItem) {
      if (newPos >= this.state.playback?.currentItem.duration_ms) {
        this.logger.log('Track ended, resetting position.')
        this.stopPlaybackLoop()
        this.trackEnded()
        return
      }
    } else {
      this.stopPlaybackLoop()
    }
    if (this.state.playback.isPlaying) {
      this.state.playback.position_ms = newPos // Increment position by 1 second
    }
  }

  async seek(position: number): Promise<void> {
    const maxPosition = this.state.playback.currentItem?.duration_ms
    const clampedPosition =
      maxPosition !== undefined
        ? Math.min(Math.max(position, 0), maxPosition)
        : Math.max(position, 0)

    this.state.playback.position_ms = clampedPosition
  }

  setVolume(volume: number): Promise<void> | void {
    this.state.playback.volume = volume
  }
}
