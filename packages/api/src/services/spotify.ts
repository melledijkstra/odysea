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
  SpotifySearchOptions,
  SpotifySearchResponse,
  SpotifySearchType,
  Track,
} from '../definitions/spotify'
import { TokenBaseClient } from '../tokenbaseclient'

const BASE_URL = 'https://api.spotify.com/v1'
const DEFAULT_PLAYLISTS_LIMIT = 20
const DEFAULT_PLAYLIST_ITEMS_LIMIT = 100
const DEFAULT_SEARCH_LIMIT = 20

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

function isPlayableTrack(track: Track | null | undefined): track is Track {
  return Boolean(
    track && track.type === 'track' && !track.is_local && track.id && track.uri
  )
}

function isPlayablePlaylistTrack(
  item: PlaylistTrackItem | null | undefined
): item is { track: Track; is_local?: boolean } {
  if (!item || item.is_local) return false
  return item.track?.type === 'track' && isPlayableTrack(item.track)
}

function isPlaylist(
  playlist: Playlist | null | undefined
): playlist is Playlist {
  return playlist !== null && playlist !== undefined
}

function toPaginatedResponse<T>(
  items: T[],
  response: SpotifyPagingObject<unknown> | undefined,
  defaultLimit: number,
  options?: SpotifyPaginationOptions
): SpotifyPaginatedResponse<T> {
  return {
    items,
    total: response?.total ?? 0,
    limit: response?.limit ?? options?.limit ?? defaultLimit,
    offset: response?.offset ?? options?.offset ?? 0,
    next: response?.next ?? null,
    hasMore: Boolean(response?.next),
  }
}

function buildPlayBody(
  target?: string | SpotifyPlayOptions
): Record<string, unknown> {
  const body: Record<string, unknown> = {}

  if (typeof target === 'string') {
    if (target.startsWith('spotify:track')) {
      body.uris = [target]
    } else if (target) {
      body.context_uri = target
    }
    return body
  }

  if (target) {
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

  return body
}

type SpotifyErrorBody = {
  error?: { message?: string; reason?: string } | string
}

function formatSpotifyErrorDetail(
  body: SpotifyErrorBody,
  fallback: string
): string {
  const err = body?.error
  if (typeof err === 'string' && err) {
    return err
  }
  if (err && typeof err === 'object') {
    if (err.message && err.reason) {
      return `${err.message} (${err.reason})`
    }
    if (err.message) {
      return err.message
    }
  }
  return fallback
}

export class SpotifyApiClient extends TokenBaseClient {
  logger = new Logger('SpotifyApi')

  constructor(private readonly authClient: AuthClient) {
    super(BASE_URL, () => this.authClient.getAuthToken())
  }

  protected override async createError(response: Response): Promise<Error> {
    let detail = response.statusText || 'Unknown error'
    if (this.isJsonResponse(response)) {
      try {
        const body = (await response.json()) as SpotifyErrorBody
        detail = formatSpotifyErrorDetail(body, detail)
      } catch {
        // Fallback to statusText if JSON parsing fails
      }
    }
    return new Error(`Spotify API error (${response.status}): ${detail}`)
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

    return toPaginatedResponse(
      items,
      response,
      DEFAULT_PLAYLIST_ITEMS_LIMIT,
      options
    )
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

    const items = (response?.items ?? []).filter(isPlaylist)

    return toPaginatedResponse(
      items,
      response,
      DEFAULT_PLAYLISTS_LIMIT,
      options
    )
  }

  async search(
    query: string,
    types: readonly SpotifySearchType[] = ['track', 'playlist'],
    options?: SpotifySearchOptions
  ): Promise<SpotifySearchResponse> {
    const trimmedQuery = query.trim()
    if (!trimmedQuery || types.length === 0) {
      return {}
    }

    const params = new URLSearchParams()
    params.set('q', trimmedQuery)
    params.set('type', types.join(','))
    const paginationParams = buildPaginationParams(options)
    if (paginationParams) {
      for (const [key, value] of paginationParams) {
        params.set(key, value)
      }
    }
    if (options?.market) {
      params.set('market', options.market)
    }

    type RawSearchResponse = {
      tracks?: SpotifyPagingObject<Track | null>
      playlists?: SpotifyPagingObject<Playlist | null>
    }

    const response = await this.request<RawSearchResponse>(
      '/search',
      undefined,
      params
    )

    const result: SpotifySearchResponse = {}

    if (response?.tracks) {
      const tracks = (response.tracks.items ?? []).filter(isPlayableTrack)
      result.tracks = toPaginatedResponse(
        tracks,
        response.tracks,
        DEFAULT_SEARCH_LIMIT,
        options
      )
    }

    if (response?.playlists) {
      const playlists = (response.playlists.items ?? []).filter(isPlaylist)
      result.playlists = toPaginatedResponse(
        playlists,
        response.playlists,
        DEFAULT_SEARCH_LIMIT,
        options
      )
    }

    return result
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

    const body = buildPlayBody(target)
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
