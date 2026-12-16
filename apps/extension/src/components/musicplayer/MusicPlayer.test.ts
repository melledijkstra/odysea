import { flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { playlists } from '@/fixtures/musicplayer/playlists'
import { tracks } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { devices } from '@/fixtures/spotify/devices'
import MusicPlayer from './MusicPlayer.svelte'

describe('MusicPlayer (pure presentational component)', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  it('renders playlists, prompt when no playlist is selected, and forwards playlist selection callbacks', () => {
    const onSelect = vi.fn()
    const onPlay = vi.fn()

    const component = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState } },
        playlists: { items: playlists, selected: null, onSelect, onPlay },
        tracks: { items: [] },
        devices: { items: devices, playerDeviceId: devices[0].id },
      },
    })
    flushSync()

    expect(target.textContent).toContain('Select a playlist to view its tracks')
    expect(target.textContent).toContain(playlists[0].title)

    const playlistButton = Array.from(
      target.querySelectorAll<HTMLButtonElement>('button')
    ).find((button) => button.textContent?.includes(playlists[0].title))
    expect(playlistButton).toBeDefined()
    playlistButton?.click()
    flushSync()

    expect(onSelect).toHaveBeenCalledWith(playlists[0])

    unmount(component)
  })

  it('renders tracks for selected playlist and invokes onSelect when clicked', () => {
    const onSelectTrack = vi.fn()

    const component = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState } },
        playlists: { items: playlists, selected: playlists[0] },
        tracks: { items: tracks, onSelect: onSelectTrack },
        devices: { items: devices, playerDeviceId: devices[0].id },
      },
    })
    flushSync()

    expect(target.textContent).toContain(tracks[0].title)
    const trackRow = Array.from(
      target.querySelectorAll<HTMLElement>('[role="button"], button')
    ).find((el) => el.textContent?.includes(tracks[0].title))
    expect(trackRow).toBeDefined()
    trackRow?.click()
    flushSync()

    expect(onSelectTrack).toHaveBeenCalledWith(tracks[0])

    unmount(component)
  })

  it('renders playlist and track error states and invokes retry callbacks', () => {
    const onRetryPlaylists = vi.fn()
    const onRetryTracks = vi.fn()

    const component = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState } },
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
        devices: { items: devices },
      },
    })
    flushSync()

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

    unmount(component)
  })

  it('derives supportsVolume from active device and disables volume controls when unsupported or inactive', () => {
    // devices[0] is active with supports_volume: false
    const unsupportedComponent = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState, volume: 70 } },
        playlists: { items: playlists },
        tracks: { items: tracks },
        devices: { items: devices },
      },
    })
    flushSync()

    const disabledMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    expect(disabledMuteBtn?.disabled).toBe(true)
    unmount(unsupportedComponent)

    // Active device with supports_volume: true enables volume controls
    const devicesWithVolumeActive = devices.map((device, index) => ({
      ...device,
      is_active: index === 1,
    }))
    const supportedComponent = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState, volume: 70 } },
        playlists: { items: playlists },
        tracks: { items: tracks },
        devices: { items: devicesWithVolumeActive },
      },
    })
    flushSync()

    const enabledMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    expect(enabledMuteBtn?.disabled).toBe(false)
    unmount(supportedComponent)

    // No active device disables volume controls even if playerDeviceId is set
    const inactiveDevices = devices.map((device) => ({
      ...device,
      is_active: false,
    }))
    const inactiveComponent = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState, volume: 70 } },
        playlists: { items: playlists },
        tracks: { items: tracks },
        devices: { items: inactiveDevices, playerDeviceId: devices[1].id },
      },
    })
    flushSync()

    const inactiveMuteBtn = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Mute"]'
    )
    const inactiveVolumeSlider = target.querySelector<HTMLElement>(
      '[aria-label="Volume slider"]'
    )
    expect(inactiveMuteBtn?.disabled).toBe(true)
    expect(inactiveVolumeSlider?.getAttribute('data-disabled')).not.toBeNull()
    unmount(inactiveComponent)
  })

  it('forwards playback control callbacks when active', () => {
    const onPlayPause = vi.fn()
    const onNext = vi.fn()
    const onPrevious = vi.fn()
    const onToggleShuffle = vi.fn()
    const onSwitchRepeatMode = vi.fn()

    const component = mount(MusicPlayer, {
      target,
      props: {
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
        playlists: { items: playlists },
        tracks: { items: tracks },
        devices: { items: devices },
      },
    })
    flushSync()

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

    unmount(component)
  })

  function mountMusicPlayerWithSearch(
    search: NonNullable<Parameters<typeof MusicPlayer>[1]['search']>
  ) {
    const component = mount(MusicPlayer, {
      target,
      props: {
        playback: { state: { ...defaultPlaybackState } },
        playlists: { items: playlists },
        tracks: { items: tracks },
        devices: { items: devices },
        search,
      },
    })
    flushSync()
    const input = target.querySelector<HTMLInputElement>(
      'input[role="combobox"]'
    )
    return { component, input }
  }

  it('renders SearchBar in the header, forwards query changes and clear, and shows loading and empty states', () => {
    const onQueryChange = vi.fn()
    const onClear = vi.fn()

    const { component: loadingComponent, input } = mountMusicPlayerWithSearch({
      query: 'lofi',
      items: [],
      isLoading: true,
      onQueryChange,
      onClear,
    })

    expect(input).not.toBeNull()
    expect(input?.value).toBe('lofi')

    input?.focus()
    flushSync()
    expect(target.querySelector('[role="listbox"]')?.textContent).toContain(
      'Searching'
    )

    if (input) {
      input.value = 'chill'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()
    }
    expect(onQueryChange).toHaveBeenCalledWith('chill')

    const clearButton = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Clear search"]'
    )
    expect(clearButton).not.toBeNull()
    clearButton?.click()
    flushSync()
    expect(onClear).toHaveBeenCalledTimes(1)

    unmount(loadingComponent)

    const { component: emptyComponent, input: emptyInput } =
      mountMusicPlayerWithSearch({
        query: 'zzzzzz',
        items: [],
        isLoading: false,
      })

    emptyInput?.focus()
    flushSync()
    expect(target.querySelector('[role="listbox"]')?.textContent).toContain(
      'No tracks or playlists found'
    )

    unmount(emptyComponent)
  })

  it('renders track and playlist search results and invokes onSelectTrack / onSelectPlaylist while closing the dropdown', () => {
    const onSelectTrack = vi.fn()
    const onSelectPlaylist = vi.fn()
    const trackResult = tracks[0]
    const playlistResult = playlists[0]

    const { component, input } = mountMusicPlayerWithSearch({
      query: 'test',
      items: [trackResult, playlistResult],
      isLoading: false,
      onSelectTrack,
      onSelectPlaylist,
    })

    input?.focus()
    flushSync()

    const options = Array.from(
      target.querySelectorAll<HTMLElement>('[role="option"]')
    )
    expect(options).toHaveLength(2)

    expect(options[0].textContent).toContain(trackResult.title)
    expect(options[0].textContent).toContain(trackResult.artist.name)
    expect(options[0].textContent).toContain('Track')
    expect(options[0].querySelector('img')).not.toBeNull()

    expect(options[1].textContent).toContain(playlistResult.title)
    expect(options[1].textContent).toContain(playlistResult.owner ?? '')
    expect(options[1].textContent).toContain('Playlist')
    expect(options[1].querySelector('img')).not.toBeNull()

    // Select track -> plays it and closes dropdown
    options[0].click()
    flushSync()
    expect(onSelectTrack).toHaveBeenCalledWith(trackResult)
    expect(target.querySelector('[role="listbox"]')).toBeNull()

    // Reopen and select playlist -> opens it and closes dropdown
    input?.blur()
    input?.focus()
    flushSync()
    const reopenedOptions = Array.from(
      target.querySelectorAll<HTMLElement>('[role="option"]')
    )
    reopenedOptions[1].click()
    flushSync()
    expect(onSelectPlaylist).toHaveBeenCalledWith(playlistResult)
    expect(target.querySelector('[role="listbox"]')).toBeNull()

    unmount(component)
  })
})
