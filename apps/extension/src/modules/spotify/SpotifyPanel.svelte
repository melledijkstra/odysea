<script lang="ts">
  import { SpotifyController } from '@/controllers/SpotifyController'
  import MusicPlayer, {
    type MusicPlayerSearchItem,
  } from '@/components/musicplayer/MusicPlayer.svelte'
  import { spotifyState } from './spotify.state.svelte'
  import { TabLockStatus } from '@/utils/crossTabLock'
  import { authState } from '@/oauth2/auth.state.svelte'
  import { AuthButton, Button, PopPanel } from '@melledijkstra/ui/svelte'
  import type { PlaybackState, Playlist, Track } from 'MusicPlayer'
  import {
    useMusicSearchQuery,
    usePlaylistsQuery,
    usePlaylistTracksQuery,
  } from '@/queries/musicplayer'

  const SEARCH_DEBOUNCE_MS = 300

  const {
    playbackState,
    controller,
  }: {
    playbackState: PlaybackState
    controller: SpotifyController
  } = $props()

  let selectedPlaylist = $state<Playlist | null>(null)
  let searchQuery = $state('')
  let debouncedSearchQuery = $state('')

  $effect(() => {
    const trimmed = searchQuery.trim()
    if (!trimmed) {
      debouncedSearchQuery = ''
      return
    }
    const timer = setTimeout(() => {
      debouncedSearchQuery = trimmed
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  })

  const canFetchSpotifyData = $derived(
    authState.providers.spotify.isAuthenticated &&
      spotifyState.tabLockStatus !== TabLockStatus.HeldByOther
  )

  const playlistsQuery = usePlaylistsQuery(() => ({
    controller,
    enabled: canFetchSpotifyData,
  }))

  const tracksQuery = usePlaylistTracksQuery(() => ({
    controller,
    playlist: selectedPlaylist,
    enabled: canFetchSpotifyData,
  }))

  const searchResultsQuery = useMusicSearchQuery(() => ({
    controller,
    query: debouncedSearchQuery,
    enabled: canFetchSpotifyData,
  }))

  const playlists = $derived.by(() => {
    const seen: Record<string, true> = {}
    const unique: Playlist[] = []
    for (const page of playlistsQuery.data?.pages ?? []) {
      for (const playlist of page.items) {
        if (!seen[playlist.id]) {
          seen[playlist.id] = true
          unique.push(playlist)
        }
      }
    }
    return unique
  })
  const tracks = $derived(
    tracksQuery.data?.pages.flatMap((page) => page.items) ?? []
  )
  const searchItems = $derived.by<MusicPlayerSearchItem[]>(() => {
    const trimmed = searchQuery.trim()
    if (
      !trimmed ||
      trimmed !== debouncedSearchQuery ||
      !searchResultsQuery.data
    ) {
      return []
    }
    return [
      ...searchResultsQuery.data.tracks,
      ...searchResultsQuery.data.playlists,
    ]
  })
  const isSearchLoading = $derived(
    Boolean(searchQuery.trim()) &&
      (searchQuery.trim() !== debouncedSearchQuery ||
        searchResultsQuery.isFetching)
  )

  async function authenticate() {
    const token = await controller.auth.getAuthToken(true)
    if (token) {
      controller.syncState()
    }
  }

  function retryTabLock() {
    controller.retryTabLock()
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

  function handleClearSearch() {
    searchQuery = ''
    debouncedSearchQuery = ''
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
  {:else if spotifyState.tabLockStatus === TabLockStatus.HeldByOther}
    <div class="flex flex-col gap-4 items-center justify-center h-full p-6">
      <p class="text-center text-lg">
        The Spotify Music Player is already initialized in another tab
      </p>
      <p class="text-center text-sm text-zinc-500 dark:text-zinc-400">
        If you want to use the player here, close the other tab or retry below.
      </p>
      <Button onclick={retryTabLock}>Retry</Button>
    </div>
  {:else}
    <MusicPlayer
      playback={{
        state: playbackState,
        onPlayPause: handlePlayPause,
        onPrevious: () => controller.previous(),
        onNext: () => controller.next(),
        onSeek: (positionMs) => controller.seek(positionMs),
        onVolumeChange: (volume) => controller.setVolume(volume),
        onToggleShuffle: (shuffle) => controller.toggleShuffle(shuffle),
        onSwitchRepeatMode: (mode) => controller.switchRepeatMode(mode),
      }}
      playlists={{
        items: playlists,
        isLoading: playlistsQuery.isPending,
        error: playlistsQuery.isError
          ? (playlistsQuery.error?.message ?? 'Unknown error')
          : null,
        hasMore: playlistsQuery.hasNextPage,
        isFetchingMore: playlistsQuery.isFetchingNextPage,
        onRetry: () => playlistsQuery.refetch(),
        onLoadMore: () => playlistsQuery.fetchNextPage(),
        selected: selectedPlaylist,
        onSelect: (playlist) => {
          selectedPlaylist = playlist
        },
        onPlay: (playlist) => controller.playItem(playlist),
      }}
      tracks={{
        items: tracks,
        isLoading: tracksQuery.isPending,
        error: tracksQuery.isError
          ? (tracksQuery.error?.message ?? 'Unknown error')
          : null,
        hasMore: tracksQuery.hasNextPage,
        isFetchingMore: tracksQuery.isFetchingNextPage,
        onRetry: () => tracksQuery.refetch(),
        onLoadMore: () => tracksQuery.fetchNextPage(),
        onSelect: handleSelectTrack,
      }}
      devices={{
        items: spotifyState.devices,
        playerDeviceId: spotifyState.deviceId,
        isLoading: spotifyState.isLoadingDevices,
        transferringDeviceId: spotifyState.transferringDeviceId,
        onActivate: (targetDeviceId) =>
          controller.activateDevice(targetDeviceId),
        onRefresh: () => controller.refreshDevices(),
        onOpenChange: (open) => {
          if (open) {
            controller.refreshDevices()
          }
        },
      }}
      search={{
        query: searchQuery,
        items: searchItems,
        isLoading: isSearchLoading,
        error: searchResultsQuery.isError
          ? (searchResultsQuery.error?.message ?? 'Unknown error')
          : null,
        onQueryChange: (query) => {
          searchQuery = query
        },
        onClear: handleClearSearch,
        onSelectTrack: (track) => controller.playItem(track),
        onSelectPlaylist: (playlist) => {
          selectedPlaylist = playlist
        },
      }}
    />
  {/if}
</PopPanel>
