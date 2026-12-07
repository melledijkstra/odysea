import { SpotifyApiClient } from '@melledijkstra/api'
import type { AuthClient } from '@melledijkstra/auth'
import type { Playlist, Track } from 'MusicPlayer'
import {
  convertSpotifyPlaylist,
  convertSpotifyTrackToMPTrack,
  convertApiPlaybackState,
} from '@/transforms/spotify'
import { Logger } from '@/logger'

export class SpotifyApiService {
  private logger = new Logger('SpotifyApiService')
  private api: SpotifyApiClient

  constructor(authClient: AuthClient) {
    this.api = new SpotifyApiClient(authClient)
  }

  async getPlaylistItems(playlistId: string): Promise<Track[]> {
    const tracks = await this.api.getPlaylistItems(playlistId)
    return tracks.map(convertSpotifyTrackToMPTrack)
  }

  async getPlaylists(): Promise<Playlist[]> {
    try {
      const playlists = await this.api.userPlaylists()
      return playlists.map(convertSpotifyPlaylist)
    } catch (error) {
      this.logger.error('Failed to retrieve playlists', error)
      return []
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

  async play(contextUri?: string, deviceId?: string): Promise<void> {
    await this.api.play(contextUri, deviceId)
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
