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
  apiPlaybackStateTrackFixture,
  localSdkDeviceFixture,
  sdkPlaybackStateFixture,
} from '@/fixtures/spotify/api-playback'
import { defaultTrack } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import {
  createMockAuthClient,
  createMockSpotifyApiClient,
  createMockSpotifyPlayerService,
} from '@/test-utils/spotify'
import {
  createSimulatedTabLockEnv,
  flushMicrotasks,
} from '@/test-utils/crossTabLock'
import type { CrossTabLock } from '@/utils/crossTabLock'

function createTestSubject(
  overrides: Partial<PlaybackState> = {},
  tabLock?: CrossTabLock
) {
  const authClient = createMockAuthClient()
  const apiClient = createMockSpotifyApiClient()
  const playerService = createMockSpotifyPlayerService()
  const playback: PlaybackState = {
    ...defaultPlaybackState,
    ...overrides,
  }
  const controller = new SpotifyController(
    { playback },
    { authClient, apiClient, playerService, tabLock }
  )

  return { controller, authClient, apiClient, playerService }
}

describe('SpotifyController', () => {
  beforeEach(() => {
    vi.useFakeTimers()

    spotifyState.deviceId = undefined
    spotifyState.devices = []
    spotifyState.isPanelOpen = false
    spotifyState.tabLockStatus = 'pending'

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
    it('acquires the lock immediately in a single tab without ever setting held-by-other', async () => {
      const env = createSimulatedTabLockEnv('test-spotify-lock')
      const { controller, playerService } = createTestSubject(
        {},
        env.createLock()
      )

      expect(spotifyState.tabLockStatus).toBe('pending')

      await controller.initialize()

      expect(spotifyState.tabLockStatus).toBe('acquired')
      expect(playerService.initialize).toHaveBeenCalledTimes(1)
      expect(env.heldLocks.has('test-spotify-lock')).toBe(true)

      controller.destroy()
      await Promise.resolve()

      expect(spotifyState.tabLockStatus).toBe('pending')
      expect(env.heldLocks.has('test-spotify-lock')).toBe(false)
    })

    it('detects active lock in a second tab and prevents duplicate SDK initialization', async () => {
      const env = createSimulatedTabLockEnv('test-spotify-lock')
      const tab1 = createTestSubject({}, env.createLock())
      const tab2 = createTestSubject({}, env.createLock())

      await tab1.controller.initialize()
      expect(tab1.playerService.initialize).toHaveBeenCalledTimes(1)
      expect(spotifyState.tabLockStatus).toBe('acquired')

      await tab2.controller.initialize()
      expect(spotifyState.tabLockStatus).toBe('held-by-other')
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
      const env = createSimulatedTabLockEnv('test-spotify-lock')
      const tab1 = createTestSubject({}, env.createLock())
      const tab2 = createTestSubject({}, env.createLock())

      await tab1.controller.initialize()
      await tab2.controller.initialize()
      spotifyState.isPanelOpen = true
      tab2.controller.onPanelOpen()

      expect(spotifyState.tabLockStatus).toBe('held-by-other')
      expect(tab2.playerService.initialize).not.toHaveBeenCalled()

      // Tab 1 closes and releases the lock
      tab1.controller.destroy()
      await flushMicrotasks()

      expect(spotifyState.tabLockStatus).toBe('acquired')
      expect(tab2.playerService.initialize).toHaveBeenCalledTimes(1)
      expect(tab2.apiClient.getPlaybackState).toHaveBeenCalledTimes(1)

      tab2.controller.destroy()
    })

    it('releases lock on logout so another tab can acquire via retryTabLock()', async () => {
      const env = createSimulatedTabLockEnv('test-spotify-lock')
      const tab1 = createTestSubject({}, env.createLock())
      const tab2 = createTestSubject(
        {},
        env.createLock({ createChannel: () => null })
      )

      await tab1.controller.initialize()
      await tab2.controller.initialize()
      expect(spotifyState.tabLockStatus).toBe('held-by-other')

      // Tab 1 logs out -> releases lock
      await tab1.controller.handleAuthChange(false)
      await Promise.resolve()
      expect(env.heldLocks.has('test-spotify-lock')).toBe(false)

      // Tab 2 retries manually
      const acquired = await tab2.controller.retryTabLock()
      expect(acquired).toBe(true)
      expect(spotifyState.tabLockStatus).toBe('acquired')
      expect(tab2.playerService.initialize).toHaveBeenCalledTimes(1)

      tab1.controller.destroy()
      tab2.controller.destroy()
    })
  })
})
