<script lang="ts">
  import { Assets } from '@/constants'
  import {
    mdiPause,
    mdiPlay,
    mdiRepeat,
    mdiRepeatOff,
    mdiRepeatOnce,
    mdiShuffleVariant,
    mdiSkipNext,
    mdiSkipPrevious,
    mdiVolumeHigh,
    mdiVolumeLow,
    mdiVolumeMedium,
    mdiVolumeOff,
  } from '@mdi/js'
  import { Icon } from '@melledijkstra/ui/svelte'
  import { millisecondsToTime } from '@melledijkstra/toolbox'
  import type { PlaybackState } from 'MusicPlayer'
  import type { HTMLAttributes } from 'svelte/elements'
  import { Slider } from 'bits-ui'

  type PlaybackProps = {
    playbackState: PlaybackState
    hasActiveDevice?: boolean
    supportsVolume?: boolean
    onToggleShuffle?: (shuffle: boolean) => void
    onPreviousTrack?: () => void
    onPlayPause?: () => void
    onNextTrack?: () => void
    onSwitchRepeatMode?: (mode: number) => void
    onSeek?: (position_ms: number) => void
    onVolumeChange?: (volume: number) => void
    class?: HTMLAttributes<HTMLDivElement>['class']
  }

  const {
    playbackState,
    hasActiveDevice = true,
    supportsVolume = true,
    onToggleShuffle,
    onPreviousTrack,
    onPlayPause,
    onNextTrack,
    onSwitchRepeatMode,
    onSeek,
    onVolumeChange,
    ...props
  }: PlaybackProps = $props()

  const isShuffling = $derived(playbackState?.shuffle ?? false)

  const repeatMode = $derived(playbackState?.repeatMode ?? 0)
  const repeatModeIcon = $derived.by(() => {
    switch (repeatMode) {
      case 1:
        return mdiRepeatOnce
      case 2:
        return mdiRepeat
      case 0:
      default:
        return mdiRepeatOff
    }
  })

  const mediaItem = $derived(playbackState?.currentItem)
  const hasMediaItem = $derived(Boolean(mediaItem))
  const canControlPlayback = $derived(hasActiveDevice && hasMediaItem)
  const canControlVolume = $derived(canControlPlayback && supportsVolume)
  const canPlayPause = $derived(hasActiveDevice || hasMediaItem)
  const canSeek = $derived(
    canControlPlayback && (mediaItem?.duration_ms ?? 0) > 0
  )

  const position_ms = $derived(playbackState?.position_ms ?? 0)
  let isSeeking = $state(false)
  let draftPosition = $state(0)
  let prevTrackUri = $state<string | undefined>(undefined)

  $effect(() => {
    const uri = mediaItem?.uri
    if (uri !== prevTrackUri) {
      prevTrackUri = uri
      isSeeking = false
    }
  })

  const displayedPosition = $derived(isSeeking ? draftPosition : position_ms)
  const duration = $derived(
    mediaItem?.duration_ms ? millisecondsToTime(mediaItem.duration_ms) : '0:00'
  )
  const currentTime = $derived<string>(millisecondsToTime(displayedPosition))

  let isAdjustingVolume = $state(false)
  let draftVolume = $state(50)
  let previousVolume = $state(50)

  $effect(() => {
    if ((playbackState?.volume ?? 0) > 0) {
      previousVolume = playbackState.volume
    }
  })

  const displayedVolume = $derived(
    isAdjustingVolume ? draftVolume : (playbackState?.volume ?? 0)
  )
  const isMuted = $derived(displayedVolume === 0)

  const volumeIcon = $derived.by(() => {
    if (displayedVolume === 0) {
      return mdiVolumeOff
    } else if (displayedVolume < 15) {
      return mdiVolumeLow
    } else if (displayedVolume < 55) {
      return mdiVolumeMedium
    } else {
      return mdiVolumeHigh
    }
  })

  const volumeButtonTitle = $derived.by(() => {
    if (!canControlPlayback) {
      return 'Volume control unavailable'
    }
    if (!supportsVolume) {
      return 'Volume control is not supported on this device'
    }
    return isMuted ? 'Unmute' : 'Mute'
  })

  function handleSeekChange(value: number) {
    if (!canSeek) return
    isSeeking = true
    draftPosition = value
  }

  function handleSeekCommit(value: number) {
    if (!canSeek) {
      isSeeking = false
      return
    }
    isSeeking = false
    draftPosition = value
    onSeek?.(value)
  }

  function handleVolumeChange(value: number) {
    if (!canControlVolume) return
    isAdjustingVolume = true
    draftVolume = value
  }

  function handleVolumeCommit(value: number) {
    if (!canControlVolume) {
      isAdjustingVolume = false
      return
    }
    isAdjustingVolume = false
    draftVolume = value
    if (value > 0) {
      previousVolume = value
    }
    onVolumeChange?.(value)
  }

  function handleToggleMute() {
    if (!canControlVolume) return
    if (isMuted) {
      const restoredVolume = previousVolume > 0 ? previousVolume : 50
      onVolumeChange?.(restoredVolume)
    } else {
      previousVolume = displayedVolume
      onVolumeChange?.(0)
    }
  }
</script>

<div class={['text-white', props.class]}>
  <!-- Seeker -->
  <Slider.Root
    type="single"
    value={displayedPosition}
    onValueChange={handleSeekChange}
    onValueCommit={handleSeekCommit}
    disabled={!canSeek}
    max={mediaItem?.duration_ms ?? 0}
    class={[
      'bg-transparent relative flex w-full touch-none select-none items-center group/seeker',
      canSeek ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed',
    ]}
    aria-label="Seek position"
  >
    <span class="bg-white/30 relative h-1 w-full grow overflow-hidden">
      <Slider.Range class="bg-white absolute h-full" />
    </span>
    <Slider.Thumb
      index={0}
      aria-label="Seek position thumb"
      disabled={!canSeek}
      class={[
        'block size-2.5 bg-background shadow-sm cursor-pointer rounded-full',
        'dark:bg-white dark:shadow-black/30',
        'border border-white/70 hover:border-white',
        'scale-0 group-hover/seeker:scale-100 data-active:scale-120 transition-transform',
        'disabled:pointer-events-none disabled:opacity-50',
        'focus-visible:outline-hidden',
      ]}
    />
  </Slider.Root>
  <div
    class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 items-center max-w-full p-2"
  >
    <!-- Track Info -->
    <div class="flex flex-row">
      <img
        draggable="false"
        class="size-15 aspect-square rounded-sm"
        src={mediaItem?.album?.coverArtUrl ?? Assets.ALBUM_COVER_PLACEHOLDER}
        alt={mediaItem?.title ?? 'Track cover'}
      />
      <div class="flex flex-col ml-2 justify-center overflow-hidden">
        <strong class="truncate text-sm">
          {mediaItem?.title ?? 'No item playing'}
        </strong>
        <p class="truncate text-xs">
          {mediaItem?.artist.name ?? '-'}
        </p>
      </div>
    </div>
    <!-- Controls -->
    <div class="flex flex-col gap-3">
      <div class="flex flex-row gap-3 items-center">
        <button
          type="button"
          class="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!canControlPlayback}
          onclick={() => {
            onToggleShuffle?.(!isShuffling)
          }}
          aria-label={isShuffling ? 'Disable shuffle' : 'Enable shuffle'}
          title={isShuffling ? 'Disable shuffle' : 'Enable shuffle'}
        >
          <Icon
            class="size-6 {isShuffling ? 'text-green-500' : ''}"
            path={mdiShuffleVariant}
          />
        </button>
        <button
          type="button"
          class="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!canControlPlayback}
          onclick={() => onPreviousTrack?.()}
          aria-label="Previous track"
          title="Previous track"
        >
          <Icon class="size-6" path={mdiSkipPrevious} />
        </button>
        <button
          type="button"
          class="cursor-pointer p-1 rounded-full bg-white text-black disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!canPlayPause}
          onclick={() => onPlayPause?.()}
          aria-label={playbackState?.isPlaying ? 'Pause' : 'Play'}
          title={playbackState?.isPlaying ? 'Pause' : 'Play'}
        >
          <Icon
            class="size-6"
            path={playbackState?.isPlaying ? mdiPause : mdiPlay}
          />
        </button>
        <button
          type="button"
          class="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!canControlPlayback}
          onclick={() => onNextTrack?.()}
          aria-label="Next track"
          title="Next track"
        >
          <Icon class="size-6" path={mdiSkipNext} />
        </button>
        <button
          type="button"
          class="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!canControlPlayback}
          onclick={() =>
            onSwitchRepeatMode?.(repeatMode === 2 ? 0 : repeatMode + 1)}
          aria-label="Toggle repeat mode"
          title="Toggle repeat mode"
        >
          <Icon
            class="size-6 {repeatMode > 0 ? 'text-green-500' : ''}"
            path={repeatModeIcon}
          />
        </button>
      </div>
    </div>
    <div class="flex flex-row justify-evenly items-center">
      <!-- Time Indication (set specific width to avoid layout shift) -->
      <span
        class="w-[5em] text-sm text-nowrap"
        data-testid="playback-time-readout"
      >
        {currentTime} / {duration}
      </span>
      <!-- Volume Control -->
      <div class="flex flex-row items-center gap-2 w-[110px]">
        <button
          type="button"
          disabled={!canControlVolume}
          onclick={handleToggleMute}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          title={volumeButtonTitle}
          class="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Icon path={volumeIcon} size={20} />
        </button>
        <Slider.Root
          type="single"
          orientation="horizontal"
          value={displayedVolume}
          onValueChange={handleVolumeChange}
          onValueCommit={handleVolumeCommit}
          disabled={!canControlVolume}
          min={0}
          step={1}
          max={100}
          class={[
            'relative flex w-full touch-none select-none items-center group/volume',
            canControlVolume
              ? 'cursor-pointer'
              : 'opacity-40 cursor-not-allowed',
          ]}
          aria-label="Volume slider"
        >
          <span
            class="relative w-full h-1 grow overflow-hidden rounded bg-white/30 antialiased"
          >
            <Slider.Range class="absolute h-full bg-white rounded" />
          </span>
          <Slider.Thumb
            index={0}
            aria-label="Volume thumb"
            disabled={!canControlVolume}
            class={[
              'block size-2 bg-background shadow-sm cursor-pointer rounded-full',
              'dark:bg-white dark:shadow-black/30',
              'border border-white/70 hover:border-white',
              'scale-0 group-hover/volume:scale-100 data-active:scale-120 transition-transform',
              'disabled:pointer-events-none disabled:opacity-50',
              'focus-visible:outline-hidden',
            ]}
          />
        </Slider.Root>
      </div>
    </div>
  </div>
</div>
