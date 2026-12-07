import type { AuthClient } from '@melledijkstra/auth'
import { Logger } from '@melledijkstra/toolbox'
import type {
  Device,
  PlaybackState,
  Playlist,
  Track,
} from '../definitions/spotify'
import { TokenBaseClient } from '../tokenbaseclient'

const BASE_URL = 'https://api.spotify.com/v1'

export class SpotifyApiClient extends TokenBaseClient {
  logger = new Logger('SpotifyApi')

  constructor(private readonly authClient: AuthClient) {
    super(BASE_URL, () => this.authClient.getAuthToken())
  }

  override async request<T>(
    endpoint: string,
    config?: RequestInit,
    queryParams?: URLSearchParams
  ): Promise<T | undefined> {
    const url = new URL(`${this.getBaseUrl()}${endpoint}`)

    if (queryParams) {
      url.search = queryParams.toString()
    }

    const headers = await this._getHeaders()

    const response = await fetch(url.toString(), {
      ...config,
      headers: {
        ...headers,
        ...config?.headers,
      },
    })

    if (!response.ok) {
      let detail = response.statusText || 'Unknown error'
      if (response.headers.get('content-type')?.includes('application/json')) {
        try {
          const body = (await response.json()) as {
            error?: { message?: string; reason?: string } | string
          }
          if (typeof body?.error === 'string' && body.error) {
            detail = body.error
          } else if (body?.error && typeof body.error === 'object') {
            const message = body.error.message
            const reason = body.error.reason
            if (message && reason) {
              detail = `${message} (${reason})`
            } else if (message) {
              detail = message
            }
          }
        } catch {
          // Fallback to statusText if JSON parsing fails
        }
      }
      throw new Error(`Spotify API error (${response.status}): ${detail}`)
    }

    if (
      response.status !== 204 &&
      response.headers.get('content-type')?.includes('application/json')
    ) {
      return (await response.json()) as T
    }

    return undefined
  }

  async getPlaylistItems(playlistId: string): Promise<Track[]> {
    type Response = {
      items: Array<{
        track: Track
      }>
    }

    const response = await this.request<Response>(
      `/playlists/${playlistId}/tracks`
    )

    if (response) {
      return response.items.map((item) => item.track)
    }

    return []
  }

  async transferPlaybackDevice(deviceId: string, play: boolean = false) {
    try {
      await this.request(`/me/player`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          device_ids: [deviceId],
          play,
        }),
      })
      return true
    } catch (error) {
      this.logger.error('Failed to transfer playback device:', error)
      return false
    }
  }

  async availableDevices(): Promise<Device[] | undefined> {
    type Response = {
      devices: Device[]
    }

    const response = await this.request<Response>('/me/player/devices')

    if (response) {
      return response.devices
    }
  }

  async toggleShuffle(state: boolean) {
    await this.request(`/me/player/shuffle?state=${state ? 'true' : 'false'}`, {
      method: 'PUT',
    })
  }

  async userPlaylists(): Promise<Array<Playlist>> {
    const response = await this.request<{ items: Array<Playlist> }>(
      '/me/playlists'
    )

    return response?.items ?? []
  }

  async getPlaybackState() {
    this.logger.log('Retrieving playback state from Spotify Web API')
    const response = await this.request<PlaybackState>('/me/player')

    if (response) {
      return response
    }

    return undefined
  }

  async toggleRepeatMode(repeatMode: string | number): Promise<void> {
    let mode: string
    if (repeatMode === 1 || repeatMode === 'track') {
      mode = 'track'
    } else if (repeatMode === 2 || repeatMode === 'context') {
      mode = 'context'
    } else {
      mode = 'off'
    }

    await this.request(`/me/player/repeat?state=${mode}`, {
      method: 'PUT',
    })
  }

  async play(context_uri?: string, deviceId?: string) {
    const options: RequestInit = {
      method: 'PUT',
    }

    const body: Record<string, unknown> = {}

    if (context_uri?.startsWith('spotify:track')) {
      body.uris = [context_uri]
    } else if (context_uri) {
      body.context_uri = context_uri
    }

    if (Object.keys(body).length > 0) {
      options.headers = {
        'Content-Type': 'application/json',
      }
      options.body = JSON.stringify(body)
    }

    const queryParams = deviceId
      ? new URLSearchParams({ device_id: deviceId })
      : undefined

    await this.request('/me/player/play', options, queryParams)
  }

  async pause() {
    await this.request('/me/player/pause', {
      method: 'PUT',
    })
  }

  async previousTrack() {
    await this.request('/me/player/previous', {
      method: 'POST',
    })
  }

  async nextTrack() {
    await this.request('/me/player/next', {
      method: 'POST',
    })
  }

  async seek(position_ms: number) {
    await this.request(`/me/player/seek?position_ms=${position_ms}`, {
      method: 'PUT',
    })
  }

  async setVolume(volume: number) {
    await this.request(`/me/player/volume?volume_percent=${volume}`, {
      method: 'PUT',
    })
  }
}
