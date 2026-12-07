<script lang="ts">
  import { mdiVolumeHigh } from '@mdi/js'
  import { Icon } from '@melledijkstra/ui/svelte'
  import type { Track } from 'MusicPlayer'
  import { millisecondsToTime } from '@melledijkstra/toolbox'

  const {
    tracks,
    currentTrackUri,
    isPlaying = false,
    hasMore = false,
    isFetchingMore = false,
    onLoadMore,
    onTrackSelected,
  }: {
    tracks: Track[]
    currentTrackUri?: string
    isPlaying?: boolean
    hasMore?: boolean
    isFetchingMore?: boolean
    onLoadMore?: () => void
    onTrackSelected: (track: Track) => void
  } = $props()
</script>

{#snippet trackItem(track: Track)}
  {@const isActive = Boolean(currentTrackUri && track.uri === currentTrackUri)}
  <button
    type="button"
    class="flex flex-row w-full text-left items-center p-2 cursor-pointer rounded-sm transition text-white {isActive
      ? 'bg-white/15 ring-1 ring-emerald-400/40'
      : 'hover:bg-white/10'}"
    aria-current={isActive ? 'true' : undefined}
    onclick={() => onTrackSelected(track)}
  >
    <img
      class="size-10 aspect-square object-cover rounded-xs shrink-0"
      src={track.coverArtUrl || '/icons/album-cover-placeholder.png'}
      alt="Track cover"
    />
    <div class="ml-2 overflow-hidden flex-1 min-w-0">
      <p
        class="truncate text-sm font-bold {isActive
          ? 'text-emerald-400'
          : 'text-white'}"
      >
        {track.title}
      </p>
      <p class="truncate text-xs text-white/70">{track.artist.name}</p>
    </div>
    {#if isActive}
      <span
        class="ml-2 text-emerald-400 shrink-0"
        title={isPlaying ? 'Now playing' : 'Current track'}
        aria-label={isPlaying ? 'Now playing' : 'Current track'}
      >
        <Icon path={mdiVolumeHigh} size={16} color="currentColor" />
      </span>
    {/if}
    <div class="ml-2 text-xs opacity-75 shrink-0">
      {millisecondsToTime(track.duration_ms)}
    </div>
  </button>
{/snippet}

{#if tracks.length}
  <ul class="space-y-0.5 p-1">
    {#each tracks as track, index (track.uri + '-' + index)}
      <li>
        {@render trackItem(track)}
      </li>
    {/each}
  </ul>
  {#if hasMore && onLoadMore}
    <div class="flex justify-center p-2">
      <button
        type="button"
        class="px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-sm cursor-pointer disabled:cursor-default transition"
        disabled={isFetchingMore}
        onclick={onLoadMore}
      >
        {isFetchingMore ? 'Loading...' : 'Load more'}
      </button>
    </div>
  {/if}
{:else}
  <p class="p-4 text-sm text-center text-white/70">No tracks found</p>
{/if}
