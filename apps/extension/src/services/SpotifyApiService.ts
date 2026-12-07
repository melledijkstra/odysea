import { SpotifyApiClient, type SpotifyPlayOptions } from '@melledijkstra/api'
import type { AuthClient } from '@melledijkstra/auth'
import type { PageParams, PaginatedResult, Playlist, Track } from 'MusicPlayer'
import {
  convertSpotifyPlaylist,
  convertSpotifyTrackToMPTrack,
  convertApiPlaybackState,
} from '@/transforms/spotify'

export class SpotifyApiService {
  private api: SpotifyApiClient

  constructor(authClient: AuthClient) {
    this.api = new SpotifyApiClient(authClient)
  }

  async getPlaylistItems(
    playlistId: string,
    options?: PageParams
  ): Promise<PaginatedResult<Track>> {
    const page = await this.api.getPlaylistItems(playlistId, options)
    return {
      ...page,
      items: page.items.map(convertSpotifyTrackToMPTrack),
    }
  }

  async getPlaylists(options?: PageParams): Promise<PaginatedResult<Playlist>> {
    const page = await this.api.userPlaylists(options)
    return {
      ...page,
      items: page.items.map(convertSpotifyPlaylist),
    }
  }

  async toggleRepeatMode(repeatMode: string | number): Promise<void> {
    await this.api.toggleRepeatMode(repeatMode)
  }

  async availableDevices() {
    return this.api.availableDevices()
  }

  async transferPlaybackDevice(
    deviceId: string,
    play?: boolean
  ): Promise<boolean> {
    return this.api.transferPlaybackDevice(deviceId, play)
  }

  async play(
    target?: string | SpotifyPlayOptions,
    deviceId?: string
  ): Promise<void> {
    if (deviceId !== undefined) {
      await this.api.play(target, deviceId)
    } else {
      await this.api.play(target)
    }
  }

  async pause(): Promise<void> {
    await this.api.pause()
  }

  async nextTrack(): Promise<void> {
    await this.api.nextTrack()
  }

  async previousTrack(): Promise<void> {
    await this.api.previousTrack()
  }

  async setVolume(volume: number): Promise<void> {
    await this.api.setVolume(volume)
  }

  async seek(positionMs: number): Promise<void> {
    await this.api.seek(positionMs)
  }

  async getPlaybackStateWithDevice() {
    const playbackState = await this.api.getPlaybackState()
    if (playbackState) {
      return {
        playbackState: convertApiPlaybackState(playbackState),
        deviceId: playbackState.device?.id,
      }
    }
    return undefined
  }

  async getPlaybackState() {
    const result = await this.getPlaybackStateWithDevice()
    return result?.playbackState
  }

  async toggleShuffle(state: boolean): Promise<void> {
    await this.api.toggleShuffle(state)
  }
}
