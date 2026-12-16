import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpotifyController } from '@/controllers/SpotifyController'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { playlists as playlistFixtures } from '@/fixtures/musicplayer/playlists'
import { tracks as trackFixtures } from '@/fixtures/musicplayer/tracks'
import { spotifyState } from './spotify.state.svelte'
import { TabLockStatus } from '@/utils/crossTabLock'
import { authState } from '@/oauth2/auth.state.svelte'
import SpotifyPanelTestWrapper from '@/test-utils/SpotifyPanelTestWrapper.svelte'

describe('SpotifyPanel', () => {
  let target: HTMLDivElement
  let mounted: Record<string, unknown> | undefined
  let retryTabLock: ReturnType<typeof vi.fn<() => Promise<boolean>>>
  let controller: SpotifyController

  function renderPanel() {
    mounted = mount(SpotifyPanelTestWrapper, {
      target,
      props: {
        playbackState: { ...defaultPlaybackState },
        controller,
      },
    })
    flushSync()
  }

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
    mounted = undefined

    authState.providers.spotify.isAuthenticated = true
    spotifyState.deviceId = undefined
    spotifyState.devices = []
    spotifyState.isPanelOpen = true
    spotifyState.tabLockStatus = TabLockStatus.Pending

    const emptyPage = {
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
      next: null,
      hasMore: false,
    }
    retryTabLock = vi.fn<() => Promise<boolean>>().mockResolvedValue(true)
    controller = {
      auth: {
        getAuthToken: vi.fn().mockResolvedValue('dummy-token'),
      },
      getPlaylists: vi.fn().mockResolvedValue(emptyPage),
      getPlaylistItems: vi.fn().mockResolvedValue(emptyPage),
      playItem: vi.fn().mockResolvedValue(undefined),
      search: vi.fn().mockResolvedValue({ tracks: [], playlists: [] }),
      syncState: vi.fn().mockResolvedValue(undefined),
      retryTabLock,
    } as unknown as SpotifyController
  })

  afterEach(() => {
    if (mounted) {
      unmount(mounted)
    }
    target.remove()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('does not flash the locked-tab message while tabLockStatus is pending', () => {
    spotifyState.tabLockStatus = TabLockStatus.Pending
    renderPanel()

    expect(document.body.textContent).not.toContain(
      'already initialized in another tab'
    )
    expect(document.body.querySelector('.music-player')).not.toBeNull()
  })

  it('renders the music player when tabLockStatus is acquired', () => {
    spotifyState.tabLockStatus = TabLockStatus.Acquired
    renderPanel()

    expect(document.body.textContent).not.toContain(
      'already initialized in another tab'
    )
    expect(document.body.querySelector('.music-player')).not.toBeNull()
  })

  it('shows the locked-tab message with a Retry button when tabLockStatus is held-by-other', () => {
    spotifyState.tabLockStatus = TabLockStatus.HeldByOther
    renderPanel()

    expect(document.body.textContent).toContain(
      'The Spotify Music Player is already initialized in another tab'
    )
    expect(document.body.querySelector('.music-player')).toBeNull()

    const retryButton = Array.from(
      document.body.querySelectorAll('button')
    ).find((btn) => btn.textContent?.trim() === 'Retry')
    expect(retryButton).toBeDefined()

    retryButton?.click()
    expect(retryTabLock).toHaveBeenCalledTimes(1)
  })

  it('shows the authentication prompt when not authenticated', () => {
    authState.providers.spotify.isAuthenticated = false
    spotifyState.tabLockStatus = TabLockStatus.HeldByOther
    renderPanel()

    expect(document.body.textContent).toContain(
      'You are not authenticated with Spotify'
    )
    expect(document.body.textContent).not.toContain(
      'already initialized in another tab'
    )
  })

  it('debounces search queries, plays selected tracks, and opens selected playlists', async () => {
    vi.useFakeTimers()
    spotifyState.tabLockStatus = TabLockStatus.Acquired

    const searchTrack = trackFixtures[0]
    const searchPlaylist = playlistFixtures[0]
    const searchMock = vi.mocked(controller.search)
    searchMock.mockResolvedValue({
      tracks: [searchTrack],
      playlists: [searchPlaylist],
    })

    renderPanel()

    const input = document.body.querySelector<HTMLInputElement>(
      'input[role="combobox"]'
    )
    expect(input).not.toBeNull()

    input?.focus()
    if (input) {
      input.value = 'lofi'
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    flushSync()

    // Not called immediately before debounce window elapses
    expect(searchMock).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(300)
    flushSync()

    expect(searchMock).toHaveBeenCalledTimes(1)
    expect(searchMock).toHaveBeenCalledWith('lofi', { limit: 5 })

    const options = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="option"]')
    )
    expect(options).toHaveLength(2)

    // Selecting a track plays it
    options[0].click()
    flushSync()
    expect(controller.playItem).toHaveBeenCalledWith(searchTrack)

    // Reopen and select a playlist -> opens it and fetches its tracks
    input?.blur()
    input?.focus()
    flushSync()
    const reopenedOptions = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="option"]')
    )
    reopenedOptions[1].click()
    flushSync()
    await vi.runAllTimersAsync()

    expect(controller.getPlaylistItems).toHaveBeenCalledWith(
      searchPlaylist,
      expect.any(Object)
    )
  })
})
