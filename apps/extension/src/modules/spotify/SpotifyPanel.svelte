<script lang="ts">
  import { SpotifyController } from '@/controllers/SpotifyController'
  import MusicPlayer from '@/components/musicplayer/MusicPlayer.svelte'
  import { spotifyState } from './spotify.state.svelte'
  import { authState } from '@/oauth2/auth.state.svelte'
  import { AuthButton, PopPanel } from '@melledijkstra/ui/svelte'
  import { minutes } from '@melledijkstra/toolbox'
  import { createInfiniteQuery } from '@tanstack/svelte-query'
  import type { PlaybackState, Playlist, Track } from 'MusicPlayer'

  const PLAYLISTS_PAGE_SIZE = 20
  const TRACKS_PAGE_SIZE = 100

  const {
    playbackState,
    controller,
  }: {
    playbackState: PlaybackState
    controller: SpotifyController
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
    enabled: authState.providers.spotify.isAuthenticated,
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
    enabled:
      authState.providers.spotify.isAuthenticated && Boolean(selectedPlaylist),
    staleTime: minutes(5),
  }))

  const playlists = $derived(
    playlistsQuery.data?.pages.flatMap((page) => page.items) ?? []
  )
  const tracks = $derived(
    tracksQuery.data?.pages.flatMap((page) => page.items) ?? []
  )

  async function authenticate() {
    const token = await controller.auth.getAuthToken(true)
    if (token) {
      controller.syncState()
    }
  }

  function handlePlayPause() {
    if (playbackState.isPlaying) {
      controller.pause()
    } else {
      controller.play()
    }
  }

  function handleSelectTrack(track: Track) {
    if (selectedPlaylist) {
      controller.playItem(track, { contextUri: selectedPlaylist.uri })
    } else {
      controller.playItem(track)
    }
  }
</script>

<PopPanel
  panelProps={{
    size: 'large',
    nopadding: true,
  }}
  class="flex flex-col z-10"
>
  {#if !authState.providers.spotify.isAuthenticated}
    <div class="flex flex-col gap-4 items-center justify-center h-full">
      <p class="text-center text-lg">You are not authenticated with Spotify</p>
      <AuthButton provider="spotify" onclick={authenticate} />
    </div>
  {:else}
    <MusicPlayer
      {playbackState}
      {playlists}
      isLoadingPlaylists={playlistsQuery.isPending}
      playlistsError={playlistsQuery.isError
        ? (playlistsQuery.error?.message ?? 'Unknown error')
        : null}
      hasMorePlaylists={playlistsQuery.hasNextPage}
      isFetchingMorePlaylists={playlistsQuery.isFetchingNextPage}
      onRetryPlaylists={() => playlistsQuery.refetch()}
      onLoadMorePlaylists={() => playlistsQuery.fetchNextPage()}
      {selectedPlaylist}
      onSelectPlaylist={(playlist) => {
        selectedPlaylist = playlist
      }}
      onPlayPlaylist={(playlist) => controller.playItem(playlist)}
      {tracks}
      isLoadingTracks={tracksQuery.isPending}
      tracksError={tracksQuery.isError
        ? (tracksQuery.error?.message ?? 'Unknown error')
        : null}
      hasMoreTracks={tracksQuery.hasNextPage}
      isFetchingMoreTracks={tracksQuery.isFetchingNextPage}
      onRetryTracks={() => tracksQuery.refetch()}
      onLoadMoreTracks={() => tracksQuery.fetchNextPage()}
      onSelectTrack={handleSelectTrack}
      onPlayPause={handlePlayPause}
      onPreviousTrack={() => controller.previous()}
      onNextTrack={() => controller.next()}
      onSeek={(positionMs) => controller.seek(positionMs)}
      onVolumeChange={(volume) => controller.setVolume(volume)}
      onToggleShuffle={(shuffle) => controller.toggleShuffle(shuffle)}
      onSwitchRepeatMode={(mode) => controller.switchRepeatMode(mode)}
      deviceId={spotifyState.deviceId}
      devices={spotifyState.devices}
      isLoadingDevices={spotifyState.isLoadingDevices}
      transferringDeviceId={spotifyState.transferringDeviceId}
      onActivateDevice={(targetDeviceId) =>
        controller.activateDevice(targetDeviceId)}
      onRefreshDevices={() => controller.refreshDevices()}
      onDevicesOpenChange={(open) => {
        if (open) {
          controller.refreshDevices()
        }
      }}
    />
  {/if}
</PopPanel>
