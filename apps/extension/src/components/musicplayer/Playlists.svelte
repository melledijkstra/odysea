<script lang="ts">
  import type { Playlist } from 'MusicPlayer'
  import PlaylistItem from './PlaylistItem.svelte'

  const {
    playlists,
    selectedPlaylistId,
    hasMore = false,
    isFetchingMore = false,
    onLoadMore,
    onPlaylistSelected,
    onPlaylistPlay,
  }: {
    playlists: Playlist[]
    selectedPlaylistId?: string
    hasMore?: boolean
    isFetchingMore?: boolean
    onLoadMore?: () => void
    onPlaylistSelected: (playlist: Playlist) => void
    onPlaylistPlay: (playlist: Playlist) => void
  } = $props()
</script>

{#if playlists.length}
  <ul class="space-y-0.5 p-1">
    {#each playlists as playlist, index (`${playlist.id}-${index}`)}
      <li>
        <PlaylistItem
          {playlist}
          selected={playlist.id === selectedPlaylistId}
          {onPlaylistPlay}
          {onPlaylistSelected}
        />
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
  <p class="p-4 text-sm text-center text-white/70">No playlists found</p>
{/if}
