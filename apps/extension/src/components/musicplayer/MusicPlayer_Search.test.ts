import { flushSync } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { playlists } from '@/fixtures/musicplayer/playlists'
import { tracks } from '@/fixtures/musicplayer/tracks'
import type { MusicPlayerSearchProps } from './MusicPlayer.svelte'
import { createTestTarget, mountMusicPlayer } from '@/test-utils/musicplayer'

describe('MusicPlayer search interactions', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = createTestTarget()
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  function mountWithSearch(search: MusicPlayerSearchProps) {
    const { unmount } = mountMusicPlayer(target, { search })
    const input = target.querySelector<HTMLInputElement>(
      'input[role="combobox"]'
    )
    return { unmount, input }
  }

  it('renders SearchBar in the header, forwards query changes and clear, and shows loading and empty states', () => {
    const onQueryChange = vi.fn()
    const onClear = vi.fn()

    const { unmount: unmountLoading, input } = mountWithSearch({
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
    expect(
      document.body.querySelector('[role="listbox"]')?.textContent
    ).toContain('Searching')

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

    unmountLoading()

    const { unmount: unmountEmpty, input: emptyInput } = mountWithSearch({
      query: 'zzzzzz',
      items: [],
      isLoading: false,
    })

    emptyInput?.focus()
    flushSync()
    expect(
      document.body.querySelector('[role="listbox"]')?.textContent
    ).toContain('No tracks or playlists found')

    unmountEmpty()
  })

  it('renders track and playlist search results and invokes onSelectTrack / onSelectPlaylist while closing the dropdown', () => {
    const onSelectTrack = vi.fn()
    const onSelectPlaylist = vi.fn()
    const trackResult = tracks[0]
    const playlistResult = playlists[0]

    const { unmount, input } = mountWithSearch({
      query: 'test',
      items: [trackResult, playlistResult],
      isLoading: false,
      onSelectTrack,
      onSelectPlaylist,
    })

    input?.focus()
    flushSync()

    const options = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="option"]')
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
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()

    // Reopen and select playlist -> opens it and closes dropdown
    input?.blur()
    input?.focus()
    flushSync()
    const reopenedOptions = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="option"]')
    )
    reopenedOptions[1].click()
    flushSync()
    expect(onSelectPlaylist).toHaveBeenCalledWith(playlistResult)
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()

    unmount()
  })
})
