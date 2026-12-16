import { vi } from 'vitest'
import type { AuthClient } from '@melledijkstra/auth'
import type { SpotifyApiClient } from '@melledijkstra/api'
import type { SpotifyPlayerService } from '@/services/SpotifyPlayerService'
import { apiPlaybackStateTrackFixture } from '@/fixtures/spotify/api-playback'

type PlayerCallbacks = Parameters<SpotifyPlayerService['setCallbacks']>[0]

export function createMockAuthClient() {
  const mock = {
    isAuthenticated: vi.fn().mockResolvedValue(true),
    getAuthToken: vi.fn().mockResolvedValue('test-spotify-token'),
  }
  return mock as unknown as AuthClient & typeof mock
}

export function createMockSpotifyApiClient() {
  const emptyPage = {
    items: [],
    total: 0,
    limit: 20,
    offset: 0,
    next: null,
    hasMore: false,
  }
  const mock = {
    getPlaylistItems: vi.fn().mockResolvedValue(emptyPage),
    userPlaylists: vi.fn().mockResolvedValue(emptyPage),
    toggleRepeatMode: vi.fn().mockResolvedValue(undefined),
    availableDevices: vi.fn().mockResolvedValue([]),
    transferPlaybackDevice: vi.fn().mockResolvedValue(true),
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn().mockResolvedValue(undefined),
    nextTrack: vi.fn().mockResolvedValue(undefined),
    previousTrack: vi.fn().mockResolvedValue(undefined),
    setVolume: vi.fn().mockResolvedValue(undefined),
    seek: vi.fn().mockResolvedValue(undefined),
    getPlaybackState: vi.fn().mockResolvedValue(apiPlaybackStateTrackFixture),
    toggleShuffle: vi.fn().mockResolvedValue(undefined),
    search: vi.fn().mockResolvedValue({}),
  }
  return mock as unknown as SpotifyApiClient & typeof mock
}

export function createMockSpotifyPlayerService() {
  let callbacks: PlayerCallbacks | undefined

  const mock = {
    setCallbacks: vi.fn((cbs: PlayerCallbacks) => {
      callbacks = cbs
    }),
    initialize: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn(),
    togglePlay: vi.fn().mockResolvedValue(undefined),
    resume: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn().mockResolvedValue(undefined),
    nextTrack: vi.fn().mockResolvedValue(undefined),
    previousTrack: vi.fn().mockResolvedValue(undefined),
    setVolume: vi.fn().mockResolvedValue(undefined),
    getVolume: vi.fn().mockResolvedValue(0.8),
    seek: vi.fn().mockResolvedValue(undefined),
    getCurrentState: vi.fn().mockResolvedValue(null),
    hasPlayer: vi.fn().mockReturnValue(true),
    emitReady: (deviceId: string) => callbacks?.onReady(deviceId),
    emitNotReady: (deviceId: string) => callbacks?.onNotReady(deviceId),
    emitStateChanged: (state: Spotify.PlaybackState | null) =>
      callbacks?.onStateChanged(state),
  }
  return mock as unknown as SpotifyPlayerService & typeof mock
}
