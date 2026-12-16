import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { PlaybackState, Track } from 'MusicPlayer'
import {
  SpotifyController,
  RECONCILE_DELAY_MS,
  POLL_INTERVAL_MS,
  SPOTIFY_PLAYER_LOCK_NAME,
} from './SpotifyController'
import { spotifyState } from '@/modules/spotify/spotify.state.svelte'
import {
  apiDeviceFixture,
  apiPlaybackStateTrackFixture,
  apiTrackFixture,
  localSdkDeviceFixture,
  sdkPlaybackStateFixture,
} from '@/fixtures/spotify/api-playback'
import {
  playlistWithCoverFixture,
  playlistWithNullImagesFixture,
} from '@/fixtures/spotify/playlists'
import { defaultTrack } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import {
  createMockAuthClient,
  createMockSpotifyApiClient,
  createMockSpotifyPlayerService,
} from '@/test-utils/spotify'
import { stubBrowserLockApis, flushMicrotasks } from '@/test-utils/crossTabLock'
import { TabLockStatus } from '@/utils/crossTabLock'
import { restrictedDevice } from '@/fixtures/spotify/devices'
import { notifications } from '@/stores/notifications.svelte'

function createTestSubject(overrides: Partial<PlaybackState> = {}) {
  const authClient = createMockAuthClient()
  const apiClient = createMockSpotifyApiClient()
  const playerService = createMockSpotifyPlayerService()
  const playback: PlaybackState = {
    ...defaultPlaybackState,
    ...overrides,
  }
  const controller = new SpotifyController(
    { playback },
    { authClient, apiClient, playerService }
  )

  return { controller, authClient, apiClient, playerService }
}

describe('SpotifyController', () => {
  beforeEach(() => {
    vi.useFakeTimers()

    spotifyState.deviceId = undefined
    spotifyState.devices = []
    spotifyState.isPanelOpen = false
    spotifyState.tabLockStatus = TabLockStatus.Pending
    spotifyState.isLoadingDevices = false
    spotifyState.transferringDeviceId = null
    notifications.splice(0, notifications.length)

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
      const { controller, playerService } = createTestSubject()

      await controller.initialize()
      expect(playerService.initialize).toHaveBeenCalledTimes(1)

      // Idempotent while initialized
      await controller.initialize()
      expect(playerService.initialize).toHaveBeenCalledTimes(1)

      controller.destroy()
      expect(playerService.disconnect).toHaveBeenCalledTimes(1)

      // Can re-initialize after destroy
      await controller.initialize()
      expect(playerService.initialize).toHaveBeenCalledTimes(2)
    })

    it('syncs SDK volume when ready event fires', async () => {
      const { controller, playerService } = createTestSubject({ volume: 20 })
      await controller.initialize()

      playerService.getVolume.mockResolvedValue(0.65)
      playerService.emitReady(localSdkDeviceFixture.id)
      await vi.runAllTimersAsync()

      expect(spotifyState.deviceId).toBe(localSdkDeviceFixture.id)
      expect(controller.state.playback.volume).toBe(65)
    })
  })

  describe('isPlayerActive tracking & volume sync', () => {
    it('marks player active and syncs volume when playerStateChanged receives non-null state', async () => {
      const { controller, apiClient, playerService } = createTestSubject({
        volume: 30,
      })
      await controller.initialize()
      spotifyState.isPanelOpen = true
      controller.onPanelOpen()
      apiClient.getPlaybackState.mockClear()

      playerService.getVolume.mockResolvedValue(0.75)
      await controller.playerStateChanged(sdkPlaybackStateFixture)

      expect(controller.isPlayerActive).toBe(true)
      expect(controller.state.playback.volume).toBe(75)
      expect(controller.state.playback.currentItem?.title).toBe(
        'SDK Sample Track'
      )

      // Polling should be stopped while local SDK is active
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
      expect(apiClient.getPlaybackState).not.toHaveBeenCalled()
    })

    it('sets isPlayerActive = true during syncState when Web API reports local SDK device', async () => {
      const { controller, apiClient, playerService } = createTestSubject({
        volume: 10,
      })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      playerService.getVolume.mockResolvedValue(0.9)

      apiClient.getPlaybackState.mockResolvedValue({
        ...apiPlaybackStateTrackFixture,
        device: localSdkDeviceFixture,
      })

      await controller.syncState()

      expect(controller.isPlayerActive).toBe(true)
      expect(controller.state.playback.volume).toBe(90)
    })

    it('handles idle 204 response cleanly during syncState', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: true })
      await controller.initialize()
      apiClient.getPlaybackState.mockResolvedValue(undefined)

      await controller.syncState()

      expect(controller.isPlayerActive).toBe(false)
      expect(controller.state.playback.isPlaying).toBe(false)
    })
  })

  describe('eventual consistency & optimistic updates', () => {
    it('playItem() optimistically updates state and schedules delayed sync when external device is active', async () => {
      const { controller, apiClient } = createTestSubject({
        isPlaying: false,
        position_ms: 50,
      })
      await controller.initialize()

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(apiClient.play).toHaveBeenCalledWith(track.uri)
      expect(controller.state.playback.isPlaying).toBe(true)
      expect(controller.state.playback.position_ms).toBe(0)
      expect(controller.state.playback.currentItem).toEqual(track)
      expect(apiClient.getPlaybackState).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)
    })

    it('debounces rapid next() calls so only one reconciliation sync fires', async () => {
      const { controller, apiClient } = createTestSubject({
        position_ms: 45000,
      })
      await controller.initialize()

      await controller.next()
      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS / 2)
      await controller.next()
      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS / 2)

      expect(apiClient.nextTrack).toHaveBeenCalledTimes(2)
      expect(apiClient.getPlaybackState).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)
    })

    it('optimistically toggles shuffle and repeat mode and schedules reconciliation sync', async () => {
      const { controller, apiClient } = createTestSubject({
        shuffle: false,
        repeatMode: 0,
      })
      await controller.initialize()

      await controller.toggleShuffle(true)
      expect(controller.state.playback.shuffle).toBe(true)

      await controller.switchRepeatMode('track')
      expect(controller.state.playback.repeatMode).toBe(1)

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)
    })

    it('trackEnded() schedules delayed syncState and updates playback state', async () => {
      const { controller, apiClient } = createTestSubject({
        isPlaying: true,
        position_ms: 100,
      })
      await controller.initialize()

      apiClient.getPlaybackState.mockResolvedValue({
        ...apiPlaybackStateTrackFixture,
        progress_ms: 500,
      })

      controller.trackEnded()
      expect(apiClient.getPlaybackState).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)
      expect(controller.state.playback.position_ms).toBe(500)
    })

    it('activateDevice() transfers to external device and schedules delayed sync', async () => {
      const { controller, apiClient } = createTestSubject()
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [localSdkDeviceFixture, apiDeviceFixture]

      await controller.activateDevice(apiDeviceFixture.id)
      expect(controller.isPlayerActive).toBe(false)
      expect(
        spotifyState.devices.find((d) => d.id === apiDeviceFixture.id)
          ?.is_active
      ).toBe(true)
      expect(apiClient.getPlaybackState).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)
    })
  })

  describe('panel polling', () => {
    it('polls while panel is open, authenticated, and external device is active, then stops on close', async () => {
      const { controller, apiClient, playerService } = createTestSubject()
      await controller.initialize()

      spotifyState.isPanelOpen = true
      controller.onPanelOpen()
      // Immediate sync on open
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(2)

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(3)

      // Closing panel stops polling immediately without disconnecting SDK
      spotifyState.isPanelOpen = false
      controller.onPanelClose()
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(3)
      expect(playerService.disconnect).not.toHaveBeenCalled()
    })

    it('reads spotifyState.isPanelOpen directly during initialize() and starts polling when already open', async () => {
      const { controller, apiClient } = createTestSubject()
      spotifyState.isPanelOpen = true

      await controller.initialize()
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
      expect(apiClient.getPlaybackState).toHaveBeenCalledTimes(2)
    })
  })

  describe('cross-tab Web Playback SDK locking', () => {
    let lockEnv: ReturnType<typeof stubBrowserLockApis>

    beforeEach(() => {
      lockEnv = stubBrowserLockApis()
    })

    afterEach(() => {
      lockEnv.restore()
    })

    it('acquires the lock immediately in a single tab without ever setting held-by-other', async () => {
      const { controller, playerService } = createTestSubject()

      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Pending)

      await controller.initialize()

      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Acquired)
      expect(playerService.initialize).toHaveBeenCalledTimes(1)
      expect(lockEnv.heldLocks.has(SPOTIFY_PLAYER_LOCK_NAME)).toBe(true)

      controller.destroy()
      await Promise.resolve()

      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Pending)
      expect(lockEnv.heldLocks.has(SPOTIFY_PLAYER_LOCK_NAME)).toBe(false)
    })

    it('detects active lock in a second tab and prevents duplicate SDK initialization', async () => {
      const tab1 = createTestSubject()
      const tab2 = createTestSubject()

      await tab1.controller.initialize()
      expect(tab1.playerService.initialize).toHaveBeenCalledTimes(1)
      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Acquired)

      await tab2.controller.initialize()
      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.HeldByOther)
      expect(tab2.playerService.initialize).not.toHaveBeenCalled()

      // Opening panel on locked-out tab does not poll Web API
      spotifyState.isPanelOpen = true
      tab2.controller.onPanelOpen()
      expect(tab2.apiClient.getPlaybackState).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
      expect(tab2.apiClient.getPlaybackState).not.toHaveBeenCalled()

      tab1.controller.destroy()
      tab2.controller.destroy()
    })

    it('automatically acquires ownership in waiting tab when owning tab destroys and releases lock', async () => {
      const tab1 = createTestSubject()
      const tab2 = createTestSubject()

      await tab1.controller.initialize()
      await tab2.controller.initialize()
      spotifyState.isPanelOpen = true
      tab2.controller.onPanelOpen()

      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.HeldByOther)
      expect(tab2.playerService.initialize).not.toHaveBeenCalled()

      // Tab 1 closes and releases the lock
      tab1.controller.destroy()
      await flushMicrotasks()

      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Acquired)
      expect(tab2.playerService.initialize).toHaveBeenCalledTimes(1)
      expect(tab2.apiClient.getPlaybackState).toHaveBeenCalledTimes(1)

      tab2.controller.destroy()
    })

    it('releases lock on logout so another tab can acquire via retryTabLock()', async () => {
      vi.stubGlobal('BroadcastChannel', undefined)
      const tab1 = createTestSubject()
      const tab2 = createTestSubject()

      await tab1.controller.initialize()
      await tab2.controller.initialize()
      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.HeldByOther)

      // Tab 1 logs out -> releases lock
      await tab1.controller.handleAuthChange(false)
      await Promise.resolve()
      expect(lockEnv.heldLocks.has(SPOTIFY_PLAYER_LOCK_NAME)).toBe(false)

      // Tab 2 retries manually
      const acquired = await tab2.controller.retryTabLock()
      expect(acquired).toBe(true)
      expect(spotifyState.tabLockStatus).toBe(TabLockStatus.Acquired)
      expect(tab2.playerService.initialize).toHaveBeenCalledTimes(1)

      tab1.controller.destroy()
      tab2.controller.destroy()
    })
  })

  describe('context playback and pagination', () => {
    it('playItem() sends context_uri and offset when playing a track within a playlist context', async () => {
      const { controller, apiClient } = createTestSubject({
        isPlaying: false,
        position_ms: 0,
      })
      await controller.initialize()

      const track: Track = { ...defaultTrack }
      await controller.playItem(track, {
        contextUri: 'spotify:playlist:playlist-1',
      })

      expect(apiClient.play).toHaveBeenCalledWith({
        context_uri: 'spotify:playlist:playlist-1',
        offset: { uri: track.uri },
      })
    })

    it('forwards pagination parameters and transforms playlists in getPlaylists()', async () => {
      const { controller, apiClient } = createTestSubject()
      apiClient.userPlaylists.mockResolvedValueOnce({
        items: [playlistWithCoverFixture, playlistWithNullImagesFixture],
        total: 30,
        limit: 20,
        offset: 0,
        next: 'https://api.spotify.com/v1/me/playlists?offset=20&limit=20',
        hasMore: true,
      })

      const result = await controller.getPlaylists({ limit: 20, offset: 0 })

      expect(apiClient.userPlaylists).toHaveBeenCalledWith({
        limit: 20,
        offset: 0,
      })
      expect(result.total).toBe(30)
      expect(result.hasMore).toBe(true)
      expect(result.items).toHaveLength(2)
      expect(result.items[0].coverArtUrl).toBe(
        'https://example.com/playlist-cover.jpg'
      )
      expect(result.items[1].coverArtUrl).toBeUndefined()
    })

    it('propagates API errors from getPlaylists() instead of swallowing them', async () => {
      const { controller, apiClient } = createTestSubject()
      apiClient.userPlaylists.mockRejectedValueOnce(
        new Error('Spotify API error (401): The access token expired')
      )

      await expect(controller.getPlaylists()).rejects.toThrow(
        'Spotify API error (401): The access token expired'
      )
    })

    it('forwards pagination parameters and transforms tracks in getPlaylistItems()', async () => {
      const { controller, apiClient } = createTestSubject()
      apiClient.getPlaylistItems.mockResolvedValueOnce({
        items: [apiTrackFixture],
        total: 120,
        limit: 100,
        offset: 0,
        next: 'https://api.spotify.com/v1/playlists/playlist-1/tracks?offset=100&limit=100',
        hasMore: true,
      })

      const result = await controller.getPlaylistItems(
        {
          id: 'playlist-1',
          uri: 'spotify:playlist:playlist-1',
          title: 'Test Playlist',
          type: 'playlist',
        },
        { limit: 100, offset: 0 }
      )

      expect(apiClient.getPlaylistItems).toHaveBeenCalledWith('playlist-1', {
        limit: 100,
        offset: 0,
      })
      expect(result.total).toBe(120)
      expect(result.hasMore).toBe(true)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].uri).toBe(apiTrackFixture.uri)
    })
  })

  describe('live device discovery', () => {
    it('refreshDevices() updates devices and clears stale devices when all go offline', async () => {
      const { controller, apiClient } = createTestSubject()
      await controller.initialize()

      apiClient.availableDevices.mockResolvedValue([apiDeviceFixture])
      await controller.refreshDevices()
      expect(spotifyState.devices).toEqual([apiDeviceFixture])
      expect(spotifyState.isLoadingDevices).toBe(false)

      // All devices go offline -> stale list must be cleared
      apiClient.availableDevices.mockResolvedValue([])
      await controller.refreshDevices()
      expect(spotifyState.devices).toEqual([])
      expect(spotifyState.isLoadingDevices).toBe(false)
    })

    it('syncState() refreshes devices even when Web SDK is not initialized', async () => {
      const { controller, apiClient, playerService } = createTestSubject()
      playerService.hasPlayer.mockReturnValue(false)
      playerService.initialize.mockRejectedValue(new Error('Premium required'))
      await controller.initialize()

      apiClient.availableDevices.mockResolvedValue([apiDeviceFixture])
      await controller.syncState()

      expect(apiClient.availableDevices).toHaveBeenCalledTimes(1)
      expect(spotifyState.devices).toEqual([apiDeviceFixture])
    })
  })

  describe('playback transfer and fallback device targeting', () => {
    it('preserves isPlaying=true when transferring playback to another device', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: true })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        localSdkDeviceFixture,
        { ...apiDeviceFixture, is_active: false },
      ]

      await controller.activateDevice(apiDeviceFixture.id)

      expect(apiClient.transferPlaybackDevice).toHaveBeenCalledWith(
        apiDeviceFixture.id,
        true
      )
      expect(spotifyState.transferringDeviceId).toBeNull()
    })

    it('preserves isPlaying=false when transferring playback while paused', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: false })
      await controller.initialize()
      spotifyState.devices = [
        localSdkDeviceFixture,
        { ...apiDeviceFixture, is_active: false },
      ]

      await controller.activateDevice(apiDeviceFixture.id)

      expect(apiClient.transferPlaybackDevice).toHaveBeenCalledWith(
        apiDeviceFixture.id,
        false
      )
    })

    it('does not falsely mark device as active and adds error notification when transfer fails', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: true })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        { ...localSdkDeviceFixture, is_active: true },
        { ...apiDeviceFixture, is_active: false },
      ]
      controller.isPlayerActive = true
      apiClient.transferPlaybackDevice.mockResolvedValue(false)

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
      const { controller, apiClient } = createTestSubject()
      await controller.initialize()
      spotifyState.devices = [localSdkDeviceFixture, restrictedDevice]

      await controller.activateDevice(restrictedDevice.id)

      expect(apiClient.transferPlaybackDevice).not.toHaveBeenCalled()
      expect(spotifyState.transferringDeviceId).toBeNull()
    })

    it('playItem() falls back to local Web SDK deviceId when no device is active', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [{ ...localSdkDeviceFixture, is_active: false }]

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(apiClient.play).toHaveBeenCalledWith(
        track.uri,
        localSdkDeviceFixture.id
      )
    })

    it('play() falls back to local Web SDK deviceId when no device is active and schedules device sync', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = []
      apiClient.availableDevices.mockResolvedValue([
        { ...localSdkDeviceFixture, is_active: true },
      ])

      await controller.play()

      expect(apiClient.play).toHaveBeenCalledWith(
        undefined,
        localSdkDeviceFixture.id
      )

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.availableDevices).toHaveBeenCalledTimes(1)
      expect(spotifyState.devices).toEqual([
        { ...localSdkDeviceFixture, is_active: true },
      ])
    })

    it('play() reconciles devices when Spotify auto-activates an external device without a local fallback', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = undefined
      spotifyState.devices = [{ ...apiDeviceFixture, is_active: false }]
      apiClient.availableDevices.mockResolvedValue([
        { ...apiDeviceFixture, is_active: true },
      ])

      await controller.play()

      expect(apiClient.play).toHaveBeenCalledWith()

      await vi.advanceTimersByTimeAsync(RECONCILE_DELAY_MS)
      expect(apiClient.availableDevices).toHaveBeenCalledTimes(1)
      expect(spotifyState.devices).toEqual([
        { ...apiDeviceFixture, is_active: true },
      ])
    })

    it('playerStateChanged() marks local SDK device active and refreshes devices when transitioning from inactive to active', async () => {
      const { controller, apiClient, playerService } = createTestSubject()
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        { ...localSdkDeviceFixture, is_active: false },
        { ...apiDeviceFixture, is_active: false },
      ]
      playerService.getVolume.mockResolvedValue(0.5)
      apiClient.availableDevices.mockResolvedValue([
        { ...localSdkDeviceFixture, is_active: true },
        { ...apiDeviceFixture, is_active: false },
      ])

      await controller.playerStateChanged(sdkPlaybackStateFixture)

      expect(apiClient.availableDevices).toHaveBeenCalledTimes(1)
      expect(
        spotifyState.devices.find((d) => d.id === localSdkDeviceFixture.id)
          ?.is_active
      ).toBe(true)
    })

    it('playItem() does not override deviceId when an external device is already active', async () => {
      const { controller, apiClient } = createTestSubject({ isPlaying: false })
      await controller.initialize()
      spotifyState.deviceId = localSdkDeviceFixture.id
      spotifyState.devices = [
        { ...localSdkDeviceFixture, is_active: false },
        { ...apiDeviceFixture, is_active: true },
      ]

      const track: Track = { ...defaultTrack }
      await controller.playItem(track)

      expect(apiClient.play).toHaveBeenCalledWith(track.uri)
    })
  })

  describe('search', () => {
    it('transforms Spotify API search results into domain Track and Playlist items', async () => {
      const { controller, apiClient } = createTestSubject()
      apiClient.search.mockResolvedValue({
        tracks: {
          items: [apiTrackFixture],
          total: 1,
          limit: 5,
          offset: 0,
          next: null,
          hasMore: false,
        },
        playlists: {
          items: [playlistWithCoverFixture, playlistWithNullImagesFixture],
          total: 2,
          limit: 5,
          offset: 0,
          next: null,
          hasMore: false,
        },
      })

      const results = await controller.search('  sample  ', { limit: 5 })

      expect(apiClient.search).toHaveBeenCalledWith(
        'sample',
        ['track', 'playlist'],
        { limit: 5 }
      )
      expect(results.tracks).toHaveLength(1)
      expect(results.tracks[0]).toMatchObject({
        id: apiTrackFixture.id,
        uri: apiTrackFixture.uri,
        title: apiTrackFixture.name,
        artist: { name: apiTrackFixture.artists[0].name },
        type: 'track',
      })
      expect(results.playlists).toHaveLength(2)
      expect(results.playlists[0]).toMatchObject({
        id: playlistWithCoverFixture.id,
        uri: playlistWithCoverFixture.uri,
        title: playlistWithCoverFixture.name,
        owner: playlistWithCoverFixture.owner.display_name,
        coverArtUrl: 'https://example.com/playlist-cover.jpg',
        type: 'playlist',
      })
      expect(results.playlists[1].coverArtUrl).toBeUndefined()
    })

    it('returns empty arrays without calling apiClient.search when query is blank', async () => {
      const { controller, apiClient } = createTestSubject()

      const results = await controller.search('   ')

      expect(results).toEqual({ tracks: [], playlists: [] })
      expect(apiClient.search).not.toHaveBeenCalled()
    })
  })
})
