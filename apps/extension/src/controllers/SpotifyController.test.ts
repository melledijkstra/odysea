import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { PlaybackState, Track } from 'MusicPlayer'
import {
  SpotifyController,
  RECONCILE_DELAY_MS,
  POLL_INTERVAL_MS,
} from './SpotifyController'
import { spotifyState } from '@/modules/spotify/spotify.state.svelte'
import {
  apiDeviceFixture,
  localSdkDeviceFixture,
  sdkPlaybackStateFixture,
} from '@/fixtures/spotify/api-playback'
import { defaultTrack } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { restrictedDevice } from '@/fixtures/spotify/devices'
import { notifications } from '@/stores/notifications.svelte'

const mockApiService = {
  getPlaylistItems: vi.fn(),
  getPlaylists: vi.fn(),
  toggleRepeatMode: vi.fn(),
  availableDevices: vi.fn(),
  transferPlaybackDevice: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  nextTrack: vi.fn(),
  previousTrack: vi.fn(),
  setVolume: vi.fn(),
  seek: vi.fn(),
  getPlaybackState: vi.fn(),
  getPlaybackStateWithDevice: vi.fn(),
  toggleShuffle: vi.fn(),
}

type PlayerCallbacks = {
  onStateChanged: (state: Spotify.PlaybackState | null) => void
  onReady: (deviceId: string) => void
  onNotReady: (deviceId: string) => void
}

let capturedCallbacks: PlayerCallbacks | undefined

const mockPlayerService = {
  setCallbacks: vi.fn((cbs: PlayerCallbacks) => {
    capturedCallbacks = cbs
  }),
  initialize: vi.fn(),
  disconnect: vi.fn(),
  resume: vi.fn(),
  pause: vi.fn(),
  nextTrack: vi.fn(),
  previousTrack: vi.fn(),
  setVolume: vi.fn(),
  getVolume: vi.fn(),
  seek: vi.fn(),
  getCurrentState: vi.fn(),
  hasPlayer: vi.fn(),
}

const mockAuthClient = {
  isAuthenticated: vi.fn(),
  getAuthToken: vi.fn(),
}

vi.mock('@/oauth2/auth.state.svelte', () => ({
  authState: {
    clients: {
      get spotify() {
        return mockAuthClient
      },
    },
    providers: {
      spotify: {
        isAuthenticated: true,
      },
    },
  },
}))

vi.mock('@/services/SpotifyApiService', () => ({
  SpotifyApiService: vi.fn(function () {
    return mockApiService
  }),
}))

vi.mock('@/services/SpotifyPlayerService', () => ({
  SpotifyPlayerService: vi.fn(function () {
    return mockPlayerService
  }),
}))

function createController(overrides: Partial<PlaybackState> = {}) {
  const playback: PlaybackState = {
    ...defaultPlaybackState,
    ...overrides,
  }
  return new SpotifyController({ playback })
}

describe('SpotifyController', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    capturedCallbacks = undefined

    spotifyState.deviceId = undefined
    spotifyState.devices = []
    spotifyState.isPanelOpen = false
    spotifyState.isLoadingDevices = false
    spotifyState.transferringDeviceId = null
    notifications.splice(0, notifications.length)

    mockAuthClient.isAuthenticated.mockResolvedValue(true)
    mockPlayerService.initialize.mockResolvedValue(undefined)
    mockPlayerService.hasPlayer.mockReturnValue(true)
    mockPlayerService.getVolume.mockResolvedValue(0.8)
    mockPlayerService.getCurrentState.mockResolvedValue(null)
    mockApiService.availableDevices.mockResolvedValue([])
    mockApiService.play.mockResolvedValue(undefined)
    mockApiService.pause.mockResolvedValue(undefined)
    mockApiService.nextTrack.mockResolvedValue(undefined)
    mockApiService.previousTrack.mockResolvedValue(undefined)
    mockApiService.toggleShuffle.mockResolvedValue(undefined)
    mockApiService.toggleRepeatMode.mockResolvedValue(undefined)
    mockApiService.transferPlaybackDevice.mockResolvedValue(true)
    mockApiService.getPlaybackStateWithDevice.mockResolvedValue({
      playbackState: {
        ...defaultPlaybackState,
        isPlaying: true,
        position_ms: 5000,
      },
      deviceId: apiDeviceFixture.id,
    })

    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('lifecycle and re-initialization', () => {
    it('resets initialized flag in destroy() so re-initialization works', async () => {
      const controller = createController()

      await controller.initialize()
      expect(mockPlayerService.initialize).toHaveBeenCalledTimes(1)

      // Idempotent while initialized
      await controller.initialize()
      expect(mockPlayerService.initialize).toHaveBeenCalledTimes(1)

      controller.destroy()
      expect(mockPlayerService.disconnect).toHaveBeenCalledTimes(1)

      // Can re-initialize after destroy
      await controller.initialize()
      expect(mockPlayerService.initialize).toHaveBeenCalledTimes(2)
    })

    it('syncs SDK volume when ready event fires', async () => {
      const controller = createController({ volume: 20 })
      await controller.initialize()

      mockPlayerService.getVolume.mockResolvedValue(0.65)
      capturedCallbacks?.onReady(localSdkDeviceFixture.id)
      await vi.runAllTimersAsync()

      expect(spotifyState.deviceId).toBe(localSdkDeviceFixture.id)
      expect(controller.state.playback.volume).toBe(65)
    })
  })

  describe('isPlayerActive tracking & volume sync', () => {
    it('marks player active and syncs volume when playerStateChanged receives non-null state', async () => {
      const controller = createController({ volume: 30 })
      await controller.initialize()
      controller.setPanelOpen(true)
      mockApiService.getPlaybackStateWithDevice.mockClear()

      mockPlayerService.getVolume.mockResolvedValue(0.75)
      await controller.playerStateChanged(sdkPlaybackStateFixture)

      expect(controller.isPlayerActive).toBe(true)
      expect(controller.state.playback.volume).toBe(75)
      expect(controller.state.playback.currentItem?.title).toBe(
        'SDK Sample Track'
      )

      // Polling should be stopped while local SDK is active
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
      expect(mockApiService.getPlaybackStateWithDevice).not.toHaveBeenCalled()
    })

    it('sets isPlayerActive = true during syncState when Web API reports local SDK device', async () => {
      const controller = createController({ volume: 10 })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      mockPlayerService.getVolume.mockResolvedValue(0.9)

      mockApiService.getPlaybackStateWithDevice.mockResolvedValue({
        playbackState: {
          ...defaultPlaybackState,
          isPlaying: true,
          position_ms: 10000,
        },
        deviceId: localSdkDeviceFixture.id,
      })

      await controller.syncState()

      expect(controller.isPlayerActive).toBe(true)
      expect(controller.state.playback.volume).toBe(90)
    })

    it('handles idle 204 response cleanly during syncState', async () => {
      const controller = createController({ isPlaying: true })
      await controller.initialize()
      mockApiService.getPlaybackStateWithDevice.mockResolvedValue(undefined)

      await controller.syncState()

      expect(controller.isPlayerActive).toBe(false)
      expect(controller.state.playback.isPlaying).toBe(false)
    })
  })

  describe('eventual consistency & optimistic updates', () => {
    it('playItem() optimistically updates state and schedules delayed sync when external device is active', async () => {
      const controller = createController({ isPlaying: false, position_ms: 50 })
      await controller.initialize()

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(mockApiService.play).toHaveBeenCalledWith(track.uri)
      expect(controller.state.playback.isPlaying).toBe(true)
      expect(controller.state.playback.position_ms).toBe(0)
      expect(controller.state.playback.currentItem).toEqual(track)
      expect(mockApiService.getPlaybackStateWithDevice).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)
    })

    it('debounces rapid next() calls so only one reconciliation sync fires', async () => {
      const controller = createController({ position_ms: 45000 })
      await controller.initialize()

      await controller.next()
      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS / 2)
      await controller.next()
      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS / 2)

      expect(mockApiService.nextTrack).toHaveBeenCalledTimes(2)
      expect(mockApiService.getPlaybackStateWithDevice).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)
    })

    it('optimistically toggles shuffle and repeat mode and schedules reconciliation sync', async () => {
      const controller = createController({ shuffle: false, repeatMode: 0 })
      await controller.initialize()

      await controller.toggleShuffle(true)
      expect(controller.state.playback.shuffle).toBe(true)

      await controller.switchRepeatMode('track')
      expect(controller.state.playback.repeatMode).toBe(1)

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)
    })

    it('trackEnded() schedules delayed syncState and updates playback state', async () => {
      const controller = createController({ isPlaying: true, position_ms: 100 })
      await controller.initialize()

      const nextTrackState: PlaybackState = {
        ...defaultPlaybackState,
        isPlaying: true,
        position_ms: 500,
      }
      mockApiService.getPlaybackStateWithDevice.mockResolvedValue({
        playbackState: nextTrackState,
        deviceId: apiDeviceFixture.id,
      })

      controller.trackEnded()
      expect(mockApiService.getPlaybackStateWithDevice).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)
      expect(controller.state.playback.position_ms).toBe(500)
    })

    it('activateDevice() transfers to external device and schedules delayed sync', async () => {
      const controller = createController()
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [localSdkDeviceFixture, apiDeviceFixture]

      await controller.activateDevice(apiDeviceFixture.id)
      expect(controller.isPlayerActive).toBe(false)
      expect(
        spotifyState.devices.find((d) => d.id === apiDeviceFixture.id)
          ?.is_active
      ).toBe(true)
      expect(mockApiService.getPlaybackStateWithDevice).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)
    })
  })

  describe('panel polling', () => {
    it('polls while panel is open, authenticated, and external device is active, then stops on close', async () => {
      const controller = createController()
      await controller.initialize()

      controller.setPanelOpen(true)
      // Immediate sync on open
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(2)

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(3)

      // Closing panel stops polling immediately without disconnecting SDK
      controller.setPanelOpen(false)
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3)
      expect(mockApiService.getPlaybackStateWithDevice).toHaveBeenCalledTimes(3)
      expect(mockPlayerService.disconnect).not.toHaveBeenCalled()
    })
  })

  describe('context playback and pagination', () => {
    it('playItem() sends context_uri and offset when playing a track within a playlist context', async () => {
      const controller = createController({ isPlaying: false, position_ms: 0 })
      await controller.initialize()

      const track: Track = { ...defaultTrack }
      await controller.playItem(track, {
        contextUri: 'spotify:playlist:playlist-1',
      })

      expect(mockApiService.play).toHaveBeenCalledWith({
        context_uri: 'spotify:playlist:playlist-1',
        offset: { uri: track.uri },
      })
    })

    it('forwards pagination parameters for getPlaylists() and getPlaylistItems()', async () => {
      const controller = createController()
      const mockPlaylistPage = {
        items: [],
        total: 40,
        limit: 20,
        offset: 20,
        next: null,
        hasMore: false,
      }
      const mockTrackPage = {
        items: [],
        total: 150,
        limit: 100,
        offset: 100,
        next: null,
        hasMore: false,
      }

      mockApiService.getPlaylists.mockResolvedValueOnce(mockPlaylistPage)
      mockApiService.getPlaylistItems.mockResolvedValueOnce(mockTrackPage)

      const playlistsResult = await controller.getPlaylists({
        limit: 20,
        offset: 20,
      })
      expect(mockApiService.getPlaylists).toHaveBeenCalledWith({
        limit: 20,
        offset: 20,
      })
      expect(playlistsResult).toEqual(mockPlaylistPage)

      const tracksResult = await controller.getPlaylistItems(
        {
          id: 'playlist-1',
          uri: 'spotify:playlist:playlist-1',
          title: 'Test Playlist',
          type: 'playlist',
        },
        { limit: 100, offset: 100 }
      )
      expect(mockApiService.getPlaylistItems).toHaveBeenCalledWith(
        'playlist-1',
        { limit: 100, offset: 100 }
      )
      expect(tracksResult).toEqual(mockTrackPage)
    })
  })

  describe('live device discovery', () => {
    it('refreshDevices() updates devices and clears stale devices when all go offline', async () => {
      const controller = createController()
      await controller.initialize()

      mockApiService.availableDevices.mockResolvedValue([apiDeviceFixture])
      await controller.refreshDevices()
      expect(spotifyState.devices).toEqual([apiDeviceFixture])
      expect(spotifyState.isLoadingDevices).toBe(false)

      // All devices go offline -> stale list must be cleared
      mockApiService.availableDevices.mockResolvedValue([])
      await controller.refreshDevices()
      expect(spotifyState.devices).toEqual([])
      expect(spotifyState.isLoadingDevices).toBe(false)
    })

    it('syncState() refreshes devices even when Web SDK is not initialized', async () => {
      const controller = createController()
      mockPlayerService.hasPlayer.mockReturnValue(false)
      mockPlayerService.initialize.mockRejectedValue(
        new Error('Premium required')
      )
      await controller.initialize()

      mockApiService.availableDevices.mockResolvedValue([apiDeviceFixture])
      await controller.syncState()

      expect(mockApiService.availableDevices).toHaveBeenCalledTimes(1)
      expect(spotifyState.devices).toEqual([apiDeviceFixture])
    })
  })

  describe('playback transfer and fallback device targeting', () => {
    it('preserves isPlaying=true when transferring playback to another device', async () => {
      const controller = createController({ isPlaying: true })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        localSdkDeviceFixture,
        { ...apiDeviceFixture, is_active: false },
      ]

      await controller.activateDevice(apiDeviceFixture.id)

      expect(mockApiService.transferPlaybackDevice).toHaveBeenCalledWith(
        apiDeviceFixture.id,
        true
      )
      expect(spotifyState.transferringDeviceId).toBeNull()
    })

    it('preserves isPlaying=false when transferring playback while paused', async () => {
      const controller = createController({ isPlaying: false })
      await controller.initialize()
      spotifyState.devices = [
        localSdkDeviceFixture,
        { ...apiDeviceFixture, is_active: false },
      ]

      await controller.activateDevice(apiDeviceFixture.id)

      expect(mockApiService.transferPlaybackDevice).toHaveBeenCalledWith(
        apiDeviceFixture.id,
        false
      )
    })

    it('does not falsely mark device as active and adds error notification when transfer fails', async () => {
      const controller = createController({ isPlaying: true })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        { ...localSdkDeviceFixture, is_active: true },
        { ...apiDeviceFixture, is_active: false },
      ]
      controller.isPlayerActive = true
      mockApiService.transferPlaybackDevice.mockResolvedValue(false)

      await controller.activateDevice(apiDeviceFixture.id)

      expect(controller.isPlayerActive).toBe(true)
      expect(
        spotifyState.devices.find((d) => d.id === apiDeviceFixture.id)
          ?.is_active
      ).toBe(false)
      expect(
        spotifyState.devices.find((d) => d.id === localSdkDeviceFixture.id)
          ?.is_active
      ).toBe(true)
      expect(spotifyState.transferringDeviceId).toBeNull()
      expect(notifications).toHaveLength(1)
      expect(notifications[0].type).toBe('error')
      expect(notifications[0].message).toContain(apiDeviceFixture.name)
    })

    it('does not transfer playback to a restricted device', async () => {
      const controller = createController()
      await controller.initialize()
      spotifyState.devices = [localSdkDeviceFixture, restrictedDevice]

      await controller.activateDevice(restrictedDevice.id)

      expect(mockApiService.transferPlaybackDevice).not.toHaveBeenCalled()
      expect(spotifyState.transferringDeviceId).toBeNull()
    })

    it('playItem() falls back to local Web SDK deviceId when no device is active', async () => {
      const controller = createController({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [{ ...localSdkDeviceFixture, is_active: false }]

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(mockApiService.play).toHaveBeenCalledWith(
        track.uri,
        localSdkDeviceFixture.id
      )
    })

    it('play() falls back to local Web SDK deviceId when no device is active', async () => {
      const controller = createController({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = []

      await controller.play()

      expect(mockApiService.play).toHaveBeenCalledWith(
        undefined,
        localSdkDeviceFixture.id
      )
    })

    it('playItem() does not override deviceId when an external device is already active', async () => {
      const controller = createController({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        { ...localSdkDeviceFixture, is_active: false },
        { ...apiDeviceFixture, is_active: true },
      ]

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(mockApiService.play).toHaveBeenCalledWith(track.uri)
    })
  })
})
