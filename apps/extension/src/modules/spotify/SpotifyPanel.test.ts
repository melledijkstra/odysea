import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpotifyController } from '@/controllers/SpotifyController'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { spotifyState } from './spotify.state.svelte'

const mockAuthState = vi.hoisted(() => ({
  providers: {
    spotify: {
      isAuthenticated: true,
    },
  },
}))

vi.mock('@/oauth2/auth.state.svelte', () => ({
  authState: mockAuthState,
}))

vi.mock('@melledijkstra/ui/svelte', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@melledijkstra/ui/svelte')>()
  return {
    ...actual,
    PopPanel: (anchor: Node, props: { children?: (target: Node) => void }) => {
      props.children?.(anchor)
    },
  }
})

vi.mock('@/components/musicplayer/MusicPlayer.svelte', () => ({
  default: (anchor: Node) => {
    const marker = document.createElement('div')
    marker.setAttribute('data-testid', 'music-player')
    anchor.parentNode?.insertBefore(marker, anchor)
  },
}))

import SpotifyPanel from './SpotifyPanel.svelte'

describe('SpotifyPanel', () => {
  let target: HTMLDivElement
  let mounted: Record<string, unknown> | undefined
  let retryTabLock: ReturnType<typeof vi.fn<() => Promise<boolean>>>
  let controller: SpotifyController

  function renderPanel() {
    mounted = mount(SpotifyPanel, {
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

    mockAuthState.providers.spotify.isAuthenticated = true
    spotifyState.deviceId = undefined
    spotifyState.devices = []
    spotifyState.isPanelOpen = true
    spotifyState.tabLockStatus = 'pending'

    retryTabLock = vi.fn<() => Promise<boolean>>().mockResolvedValue(true)
    controller = {
      auth: {
        getAuthToken: vi.fn().mockResolvedValue('dummy-token'),
      },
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
    spotifyState.tabLockStatus = 'pending'
    renderPanel()

    expect(target.textContent).not.toContain(
      'already initialized in another tab'
    )
    expect(target.querySelector('[data-testid="music-player"]')).not.toBeNull()
  })

  it('renders the music player when tabLockStatus is acquired', () => {
    spotifyState.tabLockStatus = 'acquired'
    renderPanel()

    expect(target.textContent).not.toContain(
      'already initialized in another tab'
    )
    expect(target.querySelector('[data-testid="music-player"]')).not.toBeNull()
  })

  it('shows the locked-tab message with a Retry button when tabLockStatus is held-by-other', () => {
    spotifyState.tabLockStatus = 'held-by-other'
    renderPanel()

    expect(target.textContent).toContain(
      'The Spotify Music Player is already initialized in another tab'
    )
    expect(target.querySelector('[data-testid="music-player"]')).toBeNull()

    const retryButton = target.querySelector<HTMLButtonElement>('button')
    expect(retryButton?.textContent?.trim()).toBe('Retry')

    retryButton?.click()
    expect(retryTabLock).toHaveBeenCalledTimes(1)
  })

  it('shows the authentication prompt when not authenticated', () => {
    mockAuthState.providers.spotify.isAuthenticated = false
    spotifyState.tabLockStatus = 'held-by-other'
    renderPanel()

    expect(target.textContent).toContain(
      'You are not authenticated with Spotify'
    )
    expect(target.textContent).not.toContain(
      'already initialized in another tab'
    )
  })
})
