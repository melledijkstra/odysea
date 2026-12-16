import { type ComponentProps, flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { playlists } from '@/fixtures/musicplayer/playlists'
import { tracks } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { devices } from '@/fixtures/spotify/devices'
import { createTestTarget, mountMusicPlayer } from '@/test-utils/musicplayer'
import MusicPlayer from './MusicPlayer.svelte'

describe('MusicPlayer (pure presentational component)', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = createTestTarget()
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  it('renders playlists, prompt when no playlist is selected, and forwards playlist selection callbacks', () => {
    const onSelect = vi.fn()
    const onPlay = vi.fn()

    const { unmount } = mountMusicPlayer(target, {
      playlists: { items: playlists, selected: null, onSelect, onPlay },
      tracks: { items: [] },
      devices: { items: devices, playerDeviceId: devices[0].id },
    })

    expect(target.textContent).toContain('Select a playlist to view its tracks')
    expect(target.textContent).toContain(playlists[0].title)

    const playlistButton = Array.from(
      target.querySelectorAll<HTMLButtonElement>('button')
    ).find((button) => button.textContent?.includes(playlists[0].title))
    expect(playlistButton).toBeDefined()
    playlistButton?.click()
    flushSync()

    expect(onSelect).toHaveBeenCalledWith(playlists[0])

    unmount()
  })

  it('renders tracks for selected playlist and invokes onSelect when clicked', () => {
    const onSelectTrack = vi.fn()

    const { unmount } = mountMusicPlayer(target, {
      playlists: { items: playlists, selected: playlists[0] },
      tracks: { items: tracks, onSelect: onSelectTrack },
      devices: { items: devices, playerDeviceId: devices[0].id },
    })

    expect(target.textContent).toContain(tracks[0].title)
    const trackRow = Array.from(
      target.querySelectorAll<HTMLElement>('[role="button"], button')
    ).find((el) => el.textContent?.includes(tracks[0].title))
    expect(trackRow).toBeDefined()
    trackRow?.click()
    flushSync()

    expect(onSelectTrack).toHaveBeenCalledWith(tracks[0])

    unmount()
  })

  it('renders playlist and track error states and invokes retry callbacks', () => {
    const onRetryPlaylists = vi.fn()
    const onRetryTracks = vi.fn()

    const { unmount } = mountMusicPlayer(target, {
      playlists: {
        items: [],
        error: 'Failed to load playlists',
        onRetry: onRetryPlaylists,
        selected: playlists[0],
      },
      tracks: {
        items: [],
        error: 'Failed to load tracks',
        onRetry: onRetryTracks,
      },
    })

    expect(target.textContent).toContain(
      'Error loading playlists: Failed to load playlists'
    )
    expect(target.textContent).toContain(
      'Error loading tracks: Failed to load tracks'
    )

    const retryButtons = Array.from(
      target.querySelectorAll<HTMLButtonElement>('button')
    ).filter((btn) => btn.textContent?.trim() === 'Retry')
    expect(retryButtons).toHaveLength(2)

    retryButtons[0].click()
    retryButtons[1].click()
    flushSync()

    expect(onRetryPlaylists).toHaveBeenCalledTimes(1)
    expect(onRetryTracks).toHaveBeenCalledTimes(1)

    unmount()
  })

  it('derives supportsVolume from active device and disables volume controls when unsupported or inactive', () => {
    // devices[0] is active with supports_volume: false
    const { unmount: unmountUnsupported } = mountMusicPlayer(target, {
      playback: { state: { ...defaultPlaybackState, volume: 70 } },
    })

    const disabledMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    expect(disabledMuteBtn?.disabled).toBe(true)
    unmountUnsupported()

    // Active device with supports_volume: true enables volume controls
    const devicesWithVolumeActive = devices.map((device, index) => ({
      ...device,
      is_active: index === 1,
    }))
    const { unmount: unmountSupported } = mountMusicPlayer(target, {
      playback: { state: { ...defaultPlaybackState, volume: 70 } },
      devices: { items: devicesWithVolumeActive },
    })

    const enabledMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    expect(enabledMuteBtn?.disabled).toBe(false)
    unmountSupported()

    // No active device disables volume controls even if playerDeviceId is set
    const inactiveDevices = devices.map((device) => ({
      ...device,
      is_active: false,
    }))
    const { unmount: unmountInactive } = mountMusicPlayer(target, {
      playback: { state: { ...defaultPlaybackState, volume: 70 } },
      devices: { items: inactiveDevices, playerDeviceId: devices[1].id },
    })

    const inactiveMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    const inactiveVolumeSlider = target.querySelector<HTMLElement>(
      '[aria-label="Volume slider"]'
    )
    expect(inactiveMuteBtn?.disabled).toBe(true)
    expect(inactiveVolumeSlider?.getAttribute('data-disabled')).not.toBeNull()
    unmountInactive()
  })

  it('forwards playback control callbacks when active', () => {
    const onPlayPause = vi.fn()
    const onNext = vi.fn()
    const onPrevious = vi.fn()
    const onToggleShuffle = vi.fn()
    const onSwitchRepeatMode = vi.fn()

    const { unmount } = mountMusicPlayer(target, {
      playback: {
        state: {
          ...defaultPlaybackState,
          isPlaying: false,
          shuffle: false,
          repeatMode: 0,
        },
        onPlayPause,
        onNext,
        onPrevious,
        onToggleShuffle,
        onSwitchRepeatMode,
      },
    })

    target
      .querySelector<HTMLButtonElement>('button[aria-label="Play"]')
      ?.click()
    target
      .querySelector<HTMLButtonElement>('button[aria-label="Next track"]')
      ?.click()
    target
      .querySelector<HTMLButtonElement>('button[aria-label="Previous track"]')
      ?.click()
    target
      .querySelector<HTMLButtonElement>('button[aria-label="Enable shuffle"]')
      ?.click()
    target
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Toggle repeat mode"]'
      )
      ?.click()
    flushSync()

    expect(onPlayPause).toHaveBeenCalledTimes(1)
    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).toHaveBeenCalledTimes(1)
    expect(onToggleShuffle).toHaveBeenCalledWith(true)
    expect(onSwitchRepeatMode).toHaveBeenCalledWith(1)

    unmount()
  })

  function mountPlayer(overrides: {
    playlists?: Partial<ComponentProps<typeof MusicPlayer>['playlists']>
    tracks?: Partial<ComponentProps<typeof MusicPlayer>['tracks']>
  }) {
    const component = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState } },
        playlists: {
          items: playlists,
          selected: playlists[0],
          ...overrides.playlists,
        },
        tracks: {
          items: tracks,
          ...overrides.tracks,
        },
        devices: { items: devices },
      },
    })
    flushSync()
    return () => unmount(component)
  }

  function scrollViewportToBottom(viewport: HTMLElement) {
    Object.defineProperty(viewport, 'clientHeight', {
      value: 400,
      configurable: true,
    })
    Object.defineProperty(viewport, 'scrollHeight', {
      value: 1000,
      configurable: true,
    })
    Object.defineProperty(viewport, 'scrollTop', {
      value: 560,
      configurable: true,
      writable: true,
    })
    viewport.dispatchEvent(new Event('scroll'))
    flushSync()
  }

  it('auto-fetches playlists and tracks on scroll end only when hasMore && !isFetchingMore && !error', () => {
    const onLoadMorePlaylists = vi.fn()
    const onLoadMoreTracks = vi.fn()

    const cleanup = mountPlayer({
      playlists: {
        hasMore: true,
        isFetchingMore: false,
        onLoadMore: onLoadMorePlaylists,
      },
      tracks: {
        hasMore: true,
        isFetchingMore: false,
        onLoadMore: onLoadMoreTracks,
      },
    })

    // Manual "Load more" buttons should not be rendered
    const loadMoreButtons = Array.from(
      target.querySelectorAll<HTMLButtonElement>('button')
    ).filter((btn) => btn.textContent?.trim() === 'Load more')
    expect(loadMoreButtons).toHaveLength(0)

    const viewports = target.querySelectorAll<HTMLElement>(
      '[data-scroll-area-viewport]'
    )
    expect(viewports).toHaveLength(2)

    scrollViewportToBottom(viewports[0])
    scrollViewportToBottom(viewports[1])

    expect(onLoadMorePlaylists).toHaveBeenCalledTimes(1)
    expect(onLoadMoreTracks).toHaveBeenCalledTimes(1)

    cleanup()

    // Should not trigger when hasMore is false or isFetchingMore is true
    const blockedPlaylistsLoadMore = vi.fn()
    const blockedTracksLoadMore = vi.fn()

    const cleanupBlocked = mountPlayer({
      playlists: {
        hasMore: false,
        isFetchingMore: false,
        onLoadMore: blockedPlaylistsLoadMore,
      },
      tracks: {
        hasMore: true,
        isFetchingMore: true,
        onLoadMore: blockedTracksLoadMore,
      },
    })

    const blockedViewports = target.querySelectorAll<HTMLElement>(
      '[data-scroll-area-viewport]'
    )
    scrollViewportToBottom(blockedViewports[0])
    scrollViewportToBottom(blockedViewports[1])

    expect(blockedPlaylistsLoadMore).not.toHaveBeenCalled()
    expect(blockedTracksLoadMore).not.toHaveBeenCalled()

    cleanupBlocked()
  })

  it('shows a loading indicator at the bottom while isFetchingMore is true', () => {
    const cleanup = mountPlayer({
      playlists: { hasMore: true, isFetchingMore: true },
      tracks: { hasMore: true, isFetchingMore: true },
    })

    const statuses = target.querySelectorAll('[role="status"]')
    expect(statuses).toHaveLength(2)
    expect(target.textContent).toContain(playlists[0].title)
    expect(target.textContent).toContain(tracks[0].title)

    cleanup()
  })

  it('shows an inline error and Retry button on pagination failure without clearing loaded items', () => {
    const onLoadMorePlaylists = vi.fn()
    const onRetryPlaylists = vi.fn()
    const onLoadMoreTracks = vi.fn()
    const onRetryTracks = vi.fn()

    const cleanup = mountPlayer({
      playlists: {
        hasMore: true,
        error: 'Playlist page failed',
        onLoadMore: onLoadMorePlaylists,
        onRetry: onRetryPlaylists,
      },
      tracks: {
        hasMore: false,
        error: 'Tracks refresh failed',
        onLoadMore: onLoadMoreTracks,
        onRetry: onRetryTracks,
      },
    })

    // Already-loaded items must remain visible
    expect(target.textContent).toContain(playlists[0].title)
    expect(target.textContent).toContain(tracks[0].title)

    // Inline error messages are visible
    expect(target.textContent).toContain('Playlist page failed')
    expect(target.textContent).toContain('Tracks refresh failed')

    // Scrolling while in error state should not auto-trigger fetch
    const viewports = target.querySelectorAll<HTMLElement>(
      '[data-scroll-area-viewport]'
    )
    scrollViewportToBottom(viewports[0])
    scrollViewportToBottom(viewports[1])
    expect(onLoadMorePlaylists).not.toHaveBeenCalled()
    expect(onLoadMoreTracks).not.toHaveBeenCalled()

    // Inline Retry uses onLoadMore when hasMore is true, and onRetry when hasMore is false
    const retryButtons = Array.from(
      target.querySelectorAll<HTMLButtonElement>('button')
    ).filter((btn) => btn.textContent?.trim() === 'Retry')
    expect(retryButtons).toHaveLength(2)

    retryButtons[0].click()
    retryButtons[1].click()
    flushSync()

    expect(onLoadMorePlaylists).toHaveBeenCalledTimes(1)
    expect(onRetryPlaylists).not.toHaveBeenCalled()
    expect(onRetryTracks).toHaveBeenCalledTimes(1)
    expect(onLoadMoreTracks).not.toHaveBeenCalled()

    cleanup()
  })
})
