import type { AuthClient } from '@melledijkstra/auth'
import { Logger } from '@melledijkstra/toolbox'
import type {
  Device,
  PlaybackState,
  Playlist,
  PlaylistTrackItem,
  SpotifyPaginatedResponse,
  SpotifyPaginationOptions,
  SpotifyPlayOptions,
  Track,
} from '../definitions/spotify'
import { TokenBaseClient } from '../tokenbaseclient'

const BASE_URL = 'https://api.spotify.com/v1'
const DEFAULT_PLAYLISTS_LIMIT = 20
const DEFAULT_PLAYLIST_ITEMS_LIMIT = 100

type SpotifyPagingObject<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
  next: string | null
}

function buildPaginationParams(
  options?: SpotifyPaginationOptions
): URLSearchParams | undefined {
  if (options?.limit === undefined && options?.offset === undefined) {
    return undefined
  }
  const params = new URLSearchParams()
  if (options.limit !== undefined) {
    params.set('limit', String(options.limit))
  }
  if (options.offset !== undefined) {
    params.set('offset', String(options.offset))
  }
  return params
}

function isPlayablePlaylistTrack(
  item: PlaylistTrackItem | null | undefined
): item is { track: Track; is_local?: boolean } {
  if (!item || item.is_local) return false
  const track = item.track
  if (!track || track.type !== 'track') return false
  if (track.is_local || !track.id || !track.uri) return false
  return true
}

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

  async getPlaylistItems(
    playlistId: string,
    options?: SpotifyPaginationOptions
  ): Promise<SpotifyPaginatedResponse<Track>> {
    const response = await this.request<
      SpotifyPagingObject<PlaylistTrackItem | null>
    >(
      `/playlists/${playlistId}/tracks`,
      undefined,
      buildPaginationParams(options)
    )

    const items = (response?.items ?? [])
      .filter(isPlayablePlaylistTrack)
      .map((item) => item.track)

    return {
      items,
      total: response?.total ?? 0,
      limit: response?.limit ?? options?.limit ?? DEFAULT_PLAYLIST_ITEMS_LIMIT,
      offset: response?.offset ?? options?.offset ?? 0,
      next: response?.next ?? null,
      hasMore: Boolean(response?.next),
    }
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

  async userPlaylists(
    options?: SpotifyPaginationOptions
  ): Promise<SpotifyPaginatedResponse<Playlist>> {
    const response = await this.request<SpotifyPagingObject<Playlist | null>>(
      '/me/playlists',
      undefined,
      buildPaginationParams(options)
    )

    const items = (response?.items ?? []).filter(
      (playlist): playlist is Playlist =>
        playlist !== null && playlist !== undefined
    )

    return {
      items,
      total: response?.total ?? 0,
      limit: response?.limit ?? options?.limit ?? DEFAULT_PLAYLISTS_LIMIT,
      offset: response?.offset ?? options?.offset ?? 0,
      next: response?.next ?? null,
      hasMore: Boolean(response?.next),
    }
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

  async play(target?: string | SpotifyPlayOptions, deviceId?: string) {
    const options: RequestInit = {
      method: 'PUT',
    }

    const body: Record<string, unknown> = {}

    if (typeof target === 'string') {
      if (target.startsWith('spotify:track')) {
        body.uris = [target]
      } else if (target) {
        body.context_uri = target
      }
    } else if (target) {
      if (target.context_uri) {
        body.context_uri = target.context_uri
      }
      if (target.uris?.length) {
        body.uris = target.uris
      }
      if (target.offset) {
        body.offset = target.offset
      }
      if (typeof target.position_ms === 'number') {
        body.position_ms = target.position_ms
      }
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
