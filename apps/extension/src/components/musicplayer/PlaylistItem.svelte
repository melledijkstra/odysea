<script lang="ts">
  import { Assets } from '@/constants'
  import { mdiPlay } from '@mdi/js'
  import { Icon } from '@melledijkstra/ui/svelte'
  import type { Playlist } from 'MusicPlayer'

  const {
    playlist,
    selected = false,
    onPlaylistPlay,
    onPlaylistSelected,
  }: {
    playlist: Playlist
    selected?: boolean
    onPlaylistPlay: (playlist: Playlist) => void
    onPlaylistSelected: (playlist: Playlist) => void
  } = $props()
</script>

<div
  class="relative flex flex-row gap-2 w-full items-center p-2 rounded-sm transition text-white {selected
    ? 'bg-white/15 ring-1 ring-white/25'
    : 'hover:bg-white/10'}"
>
  <button
    type="button"
    class="relative z-10 cursor-pointer shrink-0 group/cover rounded-xs overflow-hidden"
    onclick={() => onPlaylistPlay(playlist)}
    aria-label="Play {playlist.title}"
    title="Play {playlist.title}"
  >
    <img
      class="size-10 aspect-square object-cover"
      src={playlist.coverArtUrl || Assets.ALBUM_COVER_PLACEHOLDER}
      alt="Playlist cover"
    />
    <span
      class="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover/cover:opacity-100 group-focus-visible/cover:opacity-100 transition-opacity"
      aria-hidden="true"
    >
      <Icon path={mdiPlay} size={20} color="white" />
    </span>
  </button>
  <button
    type="button"
    class="flex-1 min-w-0 flex flex-col overflow-hidden text-sm items-start text-left cursor-pointer after:content-[''] after:absolute after:inset-0"
    onclick={() => onPlaylistSelected(playlist)}
    aria-current={selected ? 'true' : undefined}
  >
    <span class="w-full truncate font-medium">{playlist.title}</span>
    <span class="text-xs italic text-white/70">
      {playlist.trackCount ?? 0} songs
    </span>
  </button>
</div>
