<script lang="ts">
  import Devices from './Devices.svelte'
  import Playback from './Playback.svelte'
  import Playlists from './Playlists.svelte'
  import type {
    MusicPlayerInterface,
    Playlist,
    PlaybackState,
    Track,
  } from 'MusicPlayer'
  import type { Device } from '@melledijkstra/api'
  import ListSkeleton from './ListSkeleton.svelte'
  import { ScrollArea } from '@melledijkstra/ui/svelte'
  import TrackList from './TrackList.svelte'
  import { minutes } from '@melledijkstra/toolbox'
  import { createInfiniteQuery } from '@tanstack/svelte-query'

  const PLAYLISTS_PAGE_SIZE = 20
  const TRACKS_PAGE_SIZE = 100

  const {
    state: MPState,
    controller,
    devices,
    deviceId,
    isLoadingDevices = false,
    transferringDeviceId = null,
  }: {
    state: PlaybackState
    controller: MusicPlayerInterface
    devices: Device[]
    deviceId?: string
    isLoadingDevices?: boolean
    transferringDeviceId?: string | null
  } = $props()

  let selectedPlaylist = $state<Playlist | null>(null)

  const playlistsQuery = createInfiniteQuery(() => ({
    queryKey: ['musicplayer', 'playlists'],
    queryFn: ({ pageParam }) =>
      controller.getPlaylists({
        limit: PLAYLISTS_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined,
    staleTime: minutes(5),
  }))

  const tracksQuery = createInfiniteQuery(() => ({
    queryKey: ['musicplayer', 'tracks', selectedPlaylist?.id],
    queryFn: async ({ pageParam }) => {
      if (!selectedPlaylist) {
        return {
          items: [],
          total: 0,
          limit: TRACKS_PAGE_SIZE,
          offset: 0,
          next: null,
          hasMore: false,
        }
      }
      return controller.getPlaylistItems(selectedPlaylist, {
        limit: TRACKS_PAGE_SIZE,
        offset: pageParam,
      })
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined,
    enabled: !!selectedPlaylist,
    staleTime: minutes(5),
  }))

  const playlists = $derived(
    playlistsQuery.data?.pages.flatMap((page) => page.items) ?? []
  )
  const tracks = $derived(
    tracksQuery.data?.pages.flatMap((page) => page.items) ?? []
  )

  function playPause() {
    // Use play or pause based on current playback state
    if (MPState.isPlaying) {
      controller.pause()
    } else {
      controller.play()
    }
  }

  function selectPlaylist(playlist: Playlist) {
    selectedPlaylist = playlist
  }

  function handleTrackSelected(track: Track) {
    if (selectedPlaylist) {
      controller.playItem(track, { contextUri: selectedPlaylist.uri })
    } else {
      controller.playItem(track)
    }
  }
</script>

<div
  class="grid grid-cols-2 grid-rows-3 music-player w-full h-full overflow-hidden"
>
  <ScrollArea scrollbarClasses="bg-transparent" orientation="vertical">
    {#if playlistsQuery.isPending}
      <ListSkeleton amount={20} />
    {:else if playlistsQuery.isError}
      <div
        class="flex flex-col items-center justify-center gap-2 p-4 text-center"
      >
        <p class="text-sm text-red-400">
          Error loading playlists: {playlistsQuery.error?.message}
        </p>
        <button
          type="button"
          class="px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-sm cursor-pointer transition"
          onclick={() => playlistsQuery.refetch()}
        >
          Retry
        </button>
      </div>
    {:else if playlistsQuery.data}
      <Playlists
        {playlists}
        selectedPlaylistId={selectedPlaylist?.id}
        hasMore={playlistsQuery.hasNextPage}
        isFetchingMore={playlistsQuery.isFetchingNextPage}
        onLoadMore={() => playlistsQuery.fetchNextPage()}
        onPlaylistPlay={(playlist) => controller.playItem(playlist)}
        onPlaylistSelected={(playlist) => selectPlaylist(playlist)}
      />
    {/if}
  </ScrollArea>
  <ScrollArea scrollbarClasses="bg-transparent" orientation="vertical">
    {#if !selectedPlaylist}
      <div
        class="flex flex-col items-center justify-center h-full p-6 text-center text-white/60"
      >
        <p class="text-sm">Select a playlist to view its tracks</p>
      </div>
    {:else if tracksQuery.isPending}
      <ListSkeleton amount={20} />
    {:else if tracksQuery.isError}
      <div
        class="flex flex-col items-center justify-center gap-2 p-4 text-center"
      >
        <p class="text-sm text-red-400">
          Error loading tracks: {tracksQuery.error?.message}
        </p>
        <button
          type="button"
          class="px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-sm cursor-pointer transition"
          onclick={() => tracksQuery.refetch()}
        >
          Retry
        </button>
      </div>
    {:else if tracksQuery.data}
      <TrackList
        {tracks}
        currentTrackUri={MPState.currentItem?.uri}
        isPlaying={MPState.isPlaying}
        hasMore={tracksQuery.hasNextPage}
        isFetchingMore={tracksQuery.isFetchingNextPage}
        onLoadMore={() => tracksQuery.fetchNextPage()}
        onTrackSelected={handleTrackSelected}
      />
    {/if}
  </ScrollArea>
  <Playback
    class="col-span-2"
    playbackState={MPState}
    onPreviousTrack={() => controller.previous()}
    onPlayPause={playPause}
    onNextTrack={() => controller.next()}
    onSeek={(pos) => controller.seek(pos)}
    onVolumeChange={(volume) => controller.setVolume(volume)}
    onToggleShuffle={(shuffle) => controller.toggleShuffle?.(shuffle)}
    onSwitchRepeatMode={(mode) => controller.switchRepeatMode?.(mode)}
  />
  <Devices
    class="col-span-2"
    playerDeviceId={deviceId}
    {devices}
    isLoading={isLoadingDevices}
    {transferringDeviceId}
    onActivate={(targetDeviceId) => controller.activateDevice?.(targetDeviceId)}
    onRefresh={() => controller.refreshDevices?.()}
    onOpenChange={(open) => {
      if (open) {
        controller.refreshDevices?.()
      }
    }}
  />
</div>

<style>
  .music-player {
    grid-template-columns: 0.5fr 1fr;
    grid-template-rows: 1fr auto auto;
  }
</style>
