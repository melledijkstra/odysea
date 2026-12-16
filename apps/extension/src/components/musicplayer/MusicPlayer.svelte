<script lang="ts">
  import { mdiMusicNote, mdiPlaylistMusic } from '@mdi/js'
  import Devices from './Devices.svelte'
  import Playback from './Playback.svelte'
  import Playlists from './Playlists.svelte'
  import type { Playlist, PlaybackState, Track } from 'MusicPlayer'
  import type { Device } from '@melledijkstra/api'
  import ListSkeleton from './ListSkeleton.svelte'
  import {
    Button,
    Icon,
    ScrollArea,
    SearchBar,
    type SearchBarItemSnippetProps,
  } from '@melledijkstra/ui/svelte'
  import { Assets } from '@/constants'
  import TrackList from './TrackList.svelte'

  export type MusicPlayerSearchItem = Track | Playlist

  export type PaginatedListProps<T> = {
    items: T[]
    isLoading?: boolean
    error?: string | null
    hasMore?: boolean
    isFetchingMore?: boolean
    onRetry?: () => void
    onLoadMore?: () => void
  }

  export type MusicPlayerSearchProps = {
    query: string
    items: MusicPlayerSearchItem[]
    isLoading?: boolean
    error?: string | null
    onQueryChange?: (query: string) => void
    onClear?: () => void
    onSelectTrack?: (track: Track) => void
    onSelectPlaylist?: (playlist: Playlist) => void
  }

  export type MusicPlayerProps = {
    playback: {
      state: PlaybackState
      onPlayPause?: () => void
      onPrevious?: () => void
      onNext?: () => void
      onSeek?: (positionMs: number) => void
      onVolumeChange?: (volume: number) => void
      onToggleShuffle?: (shuffle: boolean) => void
      onSwitchRepeatMode?: (mode: number) => void
    }
    playlists: PaginatedListProps<Playlist> & {
      selected?: Playlist | null
      onSelect?: (playlist: Playlist) => void
      onPlay?: (playlist: Playlist) => void
    }
    tracks: PaginatedListProps<Track> & {
      onSelect?: (track: Track) => void
    }
    devices: {
      items: Device[]
      playerDeviceId?: string
      isLoading?: boolean
      transferringDeviceId?: string | null
      onActivate?: (deviceId: string) => void
      onRefresh?: () => void
      onOpenChange?: (open: boolean) => void
    }
    search?: MusicPlayerSearchProps
  }

  const { playback, playlists, tracks, devices, search }: MusicPlayerProps =
    $props()

  const activeDevice = $derived(
    devices.items.find((device) => device.is_active)
  )
  const hasActiveDevice = $derived(
    Boolean(activeDevice || devices.playerDeviceId)
  )
  const supportsVolume = $derived(
    activeDevice ? (activeDevice.supports_volume ?? true) : false
  )

  const SEARCH_ITEM_BADGE = {
    track: {
      label: 'Track',
      icon: mdiMusicNote,
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    playlist: {
      label: 'Playlist',
      icon: mdiPlaylistMusic,
      badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
  } as const

  function getSearchItemSubtitle(item: MusicPlayerSearchItem): string {
    if (item.type === 'track') {
      return item.artist.name
    }
    if (item.owner) {
      return item.owner
    }
    return `${item.trackCount ?? 0} songs`
  }

  function handleSelectSearchItem(item: MusicPlayerSearchItem) {
    if (item.type === 'track') {
      search?.onSelectTrack?.(item)
    } else {
      search?.onSelectPlaylist?.(item)
    }
  }

  function maybeLoadMore<T>(list: PaginatedListProps<T>) {
    if (
      !list.isLoading &&
      list.hasMore &&
      !list.isFetchingMore &&
      !list.error
    ) {
      list.onLoadMore?.()
    }
  }

  function getInlineRetry<T>(list: PaginatedListProps<T>) {
    return list.hasMore ? (list.onLoadMore ?? list.onRetry) : list.onRetry
  }

  function handlePlaylistsReachEnd() {
    maybeLoadMore(playlists)
  }

  function handleTracksReachEnd() {
    if (playlists.selected) {
      maybeLoadMore(tracks)
    }
  }
</script>

{#snippet errorState(label: string, message: string, onRetry?: () => void)}
  <div class="flex flex-col items-center justify-center gap-2 p-4 text-center">
    <p class="text-sm text-red-400">
      Error loading {label}: {message}
    </p>
    {#if onRetry}
      <Button
        class="px-3 py-1.5 text-xs bg-white/10 hover:bg-white/20 rounded-sm"
        onclick={onRetry}
      >
        Retry
      </Button>
    {/if}
  </div>
{/snippet}

{#snippet searchResultItem({
  item,
}: SearchBarItemSnippetProps<MusicPlayerSearchItem>)}
  {@const badge = SEARCH_ITEM_BADGE[item.type]}
  <div class="flex items-center gap-2.5 min-w-0">
    <img
      class="size-9 aspect-square object-cover rounded-xs shrink-0"
      src={item.coverArtUrl || Assets.ALBUM_COVER_PLACEHOLDER}
      alt="{item.title} cover"
    />
    <div class="min-w-0 flex-1 flex flex-col">
      <span class="truncate text-sm font-medium">{item.title}</span>
      <span class="truncate text-xs text-gray-500 dark:text-gray-400">
        {getSearchItemSubtitle(item)}
      </span>
    </div>
    <span
      class="inline-flex items-center gap-1 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium {badge.badgeClass}"
    >
      <Icon path={badge.icon} size={12} color="currentColor" />
      <span>{badge.label}</span>
    </span>
  </div>
{/snippet}

<div
  class={[
    'grid grid-cols-2 music-player w-full h-full overflow-hidden',
    search ? 'music-player--with-search' : '',
  ]}
>
  {#if search}
    <div
      class="col-span-2 relative z-20 px-3 pt-3 pb-2 border-b border-white/10"
    >
      <SearchBar
        value={search.query}
        items={search.items}
        loading={search.isLoading ?? false}
        placeholder="Search tracks and playlists..."
        ariaLabel="Search tracks and playlists"
        loadingText="Searching..."
        emptyText={search.error
          ? `Error searching: ${search.error}`
          : 'No tracks or playlists found'}
        getItemKey={(item) => `${item.type}:${item.id}`}
        getItemLabel={(item) => item.title}
        itemSnippet={searchResultItem}
        onchange={(query) => search.onQueryChange?.(query)}
        onclear={() => search.onClear?.()}
        onselect={handleSelectSearchItem}
      />
    </div>
  {/if}
  <ScrollArea
    scrollbarClasses="bg-transparent"
    orientation="vertical"
    onReachEnd={handlePlaylistsReachEnd}
  >
    {#if playlists.isLoading}
      <ListSkeleton amount={20} />
    {:else if playlists.error && !playlists.items.length}
      {@render errorState('playlists', playlists.error, playlists.onRetry)}
    {:else}
      <Playlists
        playlists={playlists.items}
        selectedPlaylistId={playlists.selected?.id}
        isFetchingMore={playlists.isFetchingMore}
        error={playlists.error}
        onRetry={getInlineRetry(playlists)}
        onPlaylistPlay={(playlist) => playlists.onPlay?.(playlist)}
        onPlaylistSelected={(playlist) => playlists.onSelect?.(playlist)}
      />
    {/if}
  </ScrollArea>
  <ScrollArea
    scrollbarClasses="bg-transparent"
    orientation="vertical"
    onReachEnd={handleTracksReachEnd}
  >
    {#if !playlists.selected}
      <div
        class="flex flex-col items-center justify-center h-full p-6 text-center text-white/60"
      >
        <p class="text-sm">Select a playlist to view its tracks</p>
      </div>
    {:else if tracks.isLoading}
      <ListSkeleton amount={20} />
    {:else if tracks.error && !tracks.items.length}
      {@render errorState('tracks', tracks.error, tracks.onRetry)}
    {:else}
      <TrackList
        tracks={tracks.items}
        currentTrackUri={playback.state.currentItem?.uri}
        isPlaying={playback.state.isPlaying}
        isFetchingMore={tracks.isFetchingMore}
        error={tracks.error}
        onRetry={getInlineRetry(tracks)}
        onTrackSelected={(track) => tracks.onSelect?.(track)}
      />
    {/if}
  </ScrollArea>
  <Playback
    class="col-span-2"
    playbackState={playback.state}
    {hasActiveDevice}
    {supportsVolume}
    onPreviousTrack={playback.onPrevious}
    onPlayPause={playback.onPlayPause}
    onNextTrack={playback.onNext}
    onSeek={playback.onSeek}
    onVolumeChange={playback.onVolumeChange}
    onToggleShuffle={playback.onToggleShuffle}
    onSwitchRepeatMode={playback.onSwitchRepeatMode}
  />
  <Devices
    class="col-span-2"
    playerDeviceId={devices.playerDeviceId}
    devices={devices.items}
    isLoading={devices.isLoading}
    transferringDeviceId={devices.transferringDeviceId}
    onActivate={(targetDeviceId) => devices.onActivate?.(targetDeviceId)}
    onRefresh={devices.onRefresh}
    onOpenChange={devices.onOpenChange}
  />
</div>

<style>
  .music-player {
    grid-template-columns: 0.5fr 1fr;
    grid-template-rows: 1fr auto auto;
  }

  .music-player--with-search {
    grid-template-rows: auto 1fr auto auto;
  }
</style>
