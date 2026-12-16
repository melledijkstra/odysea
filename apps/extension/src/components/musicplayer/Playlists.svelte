<script lang="ts">
  import type { Playlist } from 'MusicPlayer'
  import ListFooter from './ListFooter.svelte'
  import PlaylistItem from './PlaylistItem.svelte'

  const {
    playlists,
    selectedPlaylistId,
    isFetchingMore = false,
    error = null,
    onRetry,
    onPlaylistSelected,
    onPlaylistPlay,
  }: {
    playlists: Playlist[]
    selectedPlaylistId?: string
    isFetchingMore?: boolean
    error?: string | null
    onRetry?: () => void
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
  <ListFooter {isFetchingMore} {error} {onRetry} />
{:else}
  <p class="p-4 text-sm text-center text-white/70">No playlists found</p>
{/if}
