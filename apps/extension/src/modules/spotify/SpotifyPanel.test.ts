import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpotifyController } from '@/controllers/SpotifyController'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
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
      syncState: vi.fn().mockResolvedValue(undefined),
      retryTabLock,
    } as unknown as SpotifyController
  })

  afterEach(() => {
    if (mounted) {
      unmount(mounted)
    }
    target.remove()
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
})
