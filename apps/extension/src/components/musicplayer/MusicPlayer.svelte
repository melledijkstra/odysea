<script lang="ts">
  import Devices from './Devices.svelte'
  import Playback from './Playback.svelte'
  import Playlists from './Playlists.svelte'
  import type { Playlist, PlaybackState, Track } from 'MusicPlayer'
  import type { Device } from '@melledijkstra/api'
  import ListSkeleton from './ListSkeleton.svelte'
  import { Button, ScrollArea } from '@melledijkstra/ui/svelte'
  import TrackList from './TrackList.svelte'

  export type PaginatedListProps<T> = {
    items: T[]
    isLoading?: boolean
    error?: string | null
    hasMore?: boolean
    isFetchingMore?: boolean
    onRetry?: () => void
    onLoadMore?: () => void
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
  }

  const { playback, playlists, tracks, devices }: MusicPlayerProps = $props()

  const activeDevice = $derived(
    devices.items.find((device) => device.is_active)
  )
  const hasActiveDevice = $derived(
    Boolean(activeDevice || devices.playerDeviceId)
  )
  const supportsVolume = $derived(
    activeDevice
      ? (activeDevice.supports_volume ?? true)
      : Boolean(devices.playerDeviceId)
  )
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

<div
  class="grid grid-cols-2 grid-rows-3 music-player w-full h-full overflow-hidden"
>
  <ScrollArea scrollbarClasses="bg-transparent" orientation="vertical">
    {#if playlists.isLoading}
      <ListSkeleton amount={20} />
    {:else if playlists.error}
      {@render errorState('playlists', playlists.error, playlists.onRetry)}
    {:else}
      <Playlists
        playlists={playlists.items}
        selectedPlaylistId={playlists.selected?.id}
        hasMore={playlists.hasMore}
        isFetchingMore={playlists.isFetchingMore}
        onLoadMore={playlists.onLoadMore}
        onPlaylistPlay={(playlist) => playlists.onPlay?.(playlist)}
        onPlaylistSelected={(playlist) => playlists.onSelect?.(playlist)}
      />
    {/if}
  </ScrollArea>
  <ScrollArea scrollbarClasses="bg-transparent" orientation="vertical">
    {#if !playlists.selected}
      <div
        class="flex flex-col items-center justify-center h-full p-6 text-center text-white/60"
      >
        <p class="text-sm">Select a playlist to view its tracks</p>
      </div>
    {:else if tracks.isLoading}
      <ListSkeleton amount={20} />
    {:else if tracks.error}
      {@render errorState('tracks', tracks.error, tracks.onRetry)}
    {:else}
      <TrackList
        tracks={tracks.items}
        currentTrackUri={playback.state.currentItem?.uri}
        isPlaying={playback.state.isPlaying}
        hasMore={tracks.hasMore}
        isFetchingMore={tracks.isFetchingMore}
        onLoadMore={tracks.onLoadMore}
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
</style>
