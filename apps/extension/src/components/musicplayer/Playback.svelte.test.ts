import { flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { PlaybackState } from 'MusicPlayer'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { defaultTrack } from '@/fixtures/musicplayer/tracks'
import Playback from './Playback.svelte'

describe('Playback', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  function mockSliderRect(element: HTMLElement, width = 200) {
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      right: width,
      top: 0,
      bottom: 10,
      width,
      height: 10,
      toJSON: () => ({}),
    })
  }

  describe('smooth seeking without playback-loop conflict', () => {
    it('shows draft seek position while dragging, ignores playback-loop ticks, and commits on release', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        currentItem: { ...defaultTrack, duration_ms: 200_000 },
        isPlaying: true,
        position_ms: 10_000,
      })
      const onSeek = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          hasActiveDevice: true,
          onSeek,
        },
      })
      flushSync()

      const readout = target.querySelector<HTMLElement>(
        '[data-testid="playback-time-readout"]'
      )
      expect(readout?.textContent?.trim()).toBe('0:10 / 3:20')

      const slider = target.querySelector<HTMLElement>(
        '[aria-label="Seek position"]'
      )
      expect(slider).not.toBeNull()
      if (!slider) return
      mockSliderRect(slider, 200)
      slider.setPointerCapture = vi.fn()
      slider.releasePointerCapture = vi.fn()

      // Start dragging at 50% (100_000 ms = 1:40)
      slider.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          clientX: 100,
          pointerId: 1,
        })
      )
      flushSync()
      expect(readout?.textContent?.trim()).toBe('1:40 / 3:20')
      expect(onSeek).not.toHaveBeenCalled()

      // Simulate 1-second playbackLoop tick mutating position_ms while dragging
      state.position_ms = 11_000
      flushSync()
      // Draft position must win over playback tick
      expect(readout?.textContent?.trim()).toBe('1:40 / 3:20')

      // Drag further to 75% (150_000 ms = 2:30)
      slider.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          clientX: 150,
          pointerId: 1,
        })
      )
      flushSync()
      expect(readout?.textContent?.trim()).toBe('2:30 / 3:20')

      // Release pointer to commit seek
      slider.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          clientX: 150,
          pointerId: 1,
        })
      )
      flushSync()
      expect(onSeek).toHaveBeenCalledWith(150_000)

      // Subsequent playback ticks should reflect normally again
      state.position_ms = 152_000
      flushSync()
      expect(readout?.textContent?.trim()).toBe('2:32 / 3:20')

      unmount(component)
    })
  })

  describe('volume slider UX and mute/unmute toggle', () => {
    it('toggles mute and restores the previous non-zero volume', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        volume: 65,
      })
      const onVolumeChange = vi.fn((next: number) => {
        state.volume = next
      })

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          supportsVolume: true,
          onVolumeChange,
        },
      })
      flushSync()

      const muteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Mute"]'
      )
      expect(muteButton).not.toBeNull()
      muteButton?.click()
      flushSync()

      expect(onVolumeChange).toHaveBeenCalledWith(0)

      const unmuteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Unmute"]'
      )
      expect(unmuteButton).not.toBeNull()
      unmuteButton?.click()
      flushSync()

      expect(onVolumeChange).toHaveBeenLastCalledWith(65)

      unmount(component)
    })

    it('restores default volume of 50 when unmuting from an initial 0 volume', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        volume: 0,
      })
      const onVolumeChange = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          supportsVolume: true,
          onVolumeChange,
        },
      })
      flushSync()

      const unmuteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Unmute"]'
      )
      expect(unmuteButton).not.toBeNull()
      unmuteButton?.click()
      flushSync()

      expect(onVolumeChange).toHaveBeenCalledWith(50)

      unmount(component)
    })

    it('disables mute button and volume slider when supportsVolume is false', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        volume: 60,
      })
      const onVolumeChange = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          supportsVolume: false,
          onVolumeChange,
        },
      })
      flushSync()

      const muteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Mute"]'
      )
      const volumeSlider = target.querySelector<HTMLElement>(
        '[aria-label="Volume slider"]'
      )
      expect(muteButton?.disabled).toBe(true)
      expect(volumeSlider?.getAttribute('data-disabled')).not.toBeNull()

      muteButton?.click()
      flushSync()
      expect(onVolumeChange).not.toHaveBeenCalled()

      unmount(component)
    })

    it('renders volume track with subtle background and bright white filled range', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        volume: 50,
      })

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          supportsVolume: true,
        },
      })
      flushSync()

      const volumeSlider = target.querySelector<HTMLElement>(
        '[aria-label="Volume slider"]'
      )
      const track = volumeSlider?.querySelector('span')
      const range = volumeSlider?.querySelector('[data-slider-range]')
      expect(track?.className).toContain('bg-white/30')
      expect(range?.className).toContain('bg-white')
      expect(volumeSlider?.innerHTML).not.toContain('bg-gray-500')

      unmount(component)
    })
  })

  describe('disabled playback controls when inactive', () => {
    it('disables all playback controls and seek when there is no active device and no current item', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        currentItem: undefined,
        isPlaying: false,
        position_ms: 0,
      })
      const onPlayPause = vi.fn()
      const onPreviousTrack = vi.fn()
      const onNextTrack = vi.fn()
      const onToggleShuffle = vi.fn()
      const onSwitchRepeatMode = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          hasActiveDevice: false,
          supportsVolume: false,
          onPlayPause,
          onPreviousTrack,
          onNextTrack,
          onToggleShuffle,
          onSwitchRepeatMode,
        },
      })
      flushSync()

      const playButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Play"]'
      )
      const prevButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Previous track"]'
      )
      const nextButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Next track"]'
      )
      const shuffleButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Enable shuffle"]'
      )
      const repeatButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Toggle repeat mode"]'
      )
      const seekSlider = target.querySelector<HTMLElement>(
        '[aria-label="Seek position"]'
      )

      expect(playButton?.disabled).toBe(true)
      expect(prevButton?.disabled).toBe(true)
      expect(nextButton?.disabled).toBe(true)
      expect(shuffleButton?.disabled).toBe(true)
      expect(repeatButton?.disabled).toBe(true)
      expect(seekSlider?.getAttribute('data-disabled')).not.toBeNull()

      playButton?.click()
      prevButton?.click()
      nextButton?.click()
      shuffleButton?.click()
      repeatButton?.click()
      flushSync()

      expect(onPlayPause).not.toHaveBeenCalled()
      expect(onPreviousTrack).not.toHaveBeenCalled()
      expect(onNextTrack).not.toHaveBeenCalled()
      expect(onToggleShuffle).not.toHaveBeenCalled()
      expect(onSwitchRepeatMode).not.toHaveBeenCalled()

      unmount(component)
    })

    it('keeps play enabled when an active/fallback device exists even without a current item, while disabling track-dependent and volume controls', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        currentItem: undefined,
        isPlaying: false,
        volume: 60,
      })
      const onPlayPause = vi.fn()
      const onVolumeChange = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          hasActiveDevice: true,
          supportsVolume: true,
          onPlayPause,
          onVolumeChange,
        },
      })
      flushSync()

      const playButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Play"]'
      )
      const nextButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Next track"]'
      )
      const seekSlider = target.querySelector<HTMLElement>(
        '[aria-label="Seek position"]'
      )
      const muteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Mute"]'
      )
      const volumeSlider = target.querySelector<HTMLElement>(
        '[aria-label="Volume slider"]'
      )

      expect(playButton?.disabled).toBe(false)
      expect(nextButton?.disabled).toBe(true)
      expect(seekSlider?.getAttribute('data-disabled')).not.toBeNull()
      expect(muteButton?.disabled).toBe(true)
      expect(volumeSlider?.getAttribute('data-disabled')).not.toBeNull()

      muteButton?.click()
      playButton?.click()
      flushSync()
      expect(onVolumeChange).not.toHaveBeenCalled()
      expect(onPlayPause).toHaveBeenCalledTimes(1)

      unmount(component)
    })

    it('disables volume controls when there is no active device even if a track and supportsVolume are present', () => {
      const state = $state<PlaybackState>({
        ...defaultPlaybackState,
        volume: 60,
      })
      const onVolumeChange = vi.fn()

      const component = mount(Playback, {
        target,
        props: {
          playbackState: state,
          hasActiveDevice: false,
          supportsVolume: true,
          onVolumeChange,
        },
      })
      flushSync()

      const muteButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Mute"]'
      )
      const volumeSlider = target.querySelector<HTMLElement>(
        '[aria-label="Volume slider"]'
      )
      expect(muteButton?.disabled).toBe(true)
      expect(volumeSlider?.getAttribute('data-disabled')).not.toBeNull()

      muteButton?.click()
      flushSync()
      expect(onVolumeChange).not.toHaveBeenCalled()

      unmount(component)
    })
  })
})
