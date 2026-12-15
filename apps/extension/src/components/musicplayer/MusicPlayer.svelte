<script lang="ts">
  import Devices from './Devices.svelte'
  import Playback from './Playback.svelte'
  import Playlists from './Playlists.svelte'
  import type { Playlist, PlaybackState, Track } from 'MusicPlayer'
  import type { Device } from '@melledijkstra/api'
  import ListSkeleton from './ListSkeleton.svelte'
  import { Button, ScrollArea } from '@melledijkstra/ui/svelte'
  import TrackList from './TrackList.svelte'
  export type MusicPlayerProps = {
    playbackState: PlaybackState
    playlists: Playlist[]
    isLoadingPlaylists?: boolean
    playlistsError?: string | null
    hasMorePlaylists?: boolean
    isFetchingMorePlaylists?: boolean
    onRetryPlaylists?: () => void
    onLoadMorePlaylists?: () => void
    selectedPlaylist?: Playlist | null
    onSelectPlaylist?: (playlist: Playlist) => void
    onPlayPlaylist?: (playlist: Playlist) => void
    tracks: Track[]
    isLoadingTracks?: boolean
    tracksError?: string | null
    hasMoreTracks?: boolean
    isFetchingMoreTracks?: boolean
    onRetryTracks?: () => void
    onLoadMoreTracks?: () => void
    onSelectTrack?: (track: Track) => void
    onPlayPause?: () => void
    onPreviousTrack?: () => void
    onNextTrack?: () => void
    onSeek?: (positionMs: number) => void
    onVolumeChange?: (volume: number) => void
    onToggleShuffle?: (shuffle: boolean) => void
    onSwitchRepeatMode?: (mode: number) => void
    devices: Device[]
    deviceId?: string
    isLoadingDevices?: boolean
    transferringDeviceId?: string | null
    onActivateDevice?: (deviceId: string) => void
    onRefreshDevices?: () => void
    onDevicesOpenChange?: (open: boolean) => void
  }

  const {
    playbackState,
    playlists,
    isLoadingPlaylists = false,
    playlistsError = null,
    hasMorePlaylists = false,
    isFetchingMorePlaylists = false,
    onRetryPlaylists,
    onLoadMorePlaylists,
    selectedPlaylist = null,
    onSelectPlaylist,
    onPlayPlaylist,
    tracks,
    isLoadingTracks = false,
    tracksError = null,
    hasMoreTracks = false,
    isFetchingMoreTracks = false,
    onRetryTracks,
    onLoadMoreTracks,
    onSelectTrack,
    onPlayPause,
    onPreviousTrack,
    onNextTrack,
    onSeek,
    onVolumeChange,
    onToggleShuffle,
    onSwitchRepeatMode,
    devices,
    deviceId,
    isLoadingDevices = false,
    transferringDeviceId = null,
    onActivateDevice,
    onRefreshDevices,
    onDevicesOpenChange,
  }: MusicPlayerProps = $props()

  const activeDevice = $derived(devices.find((device) => device.is_active))
  const hasActiveDevice = $derived(Boolean(activeDevice || deviceId))
  const supportsVolume = $derived(
    activeDevice ? (activeDevice.supports_volume ?? true) : Boolean(deviceId)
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
    {#if isLoadingPlaylists}
      <ListSkeleton amount={20} />
    {:else if playlistsError}
      {@render errorState('playlists', playlistsError, onRetryPlaylists)}
    {:else}
      <Playlists
        {playlists}
        selectedPlaylistId={selectedPlaylist?.id}
        hasMore={hasMorePlaylists}
        isFetchingMore={isFetchingMorePlaylists}
        onLoadMore={onLoadMorePlaylists}
        onPlaylistPlay={(playlist) => onPlayPlaylist?.(playlist)}
        onPlaylistSelected={(playlist) => onSelectPlaylist?.(playlist)}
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
    {:else if isLoadingTracks}
      <ListSkeleton amount={20} />
    {:else if tracksError}
      {@render errorState('tracks', tracksError, onRetryTracks)}
    {:else}
      <TrackList
        {tracks}
        currentTrackUri={playbackState.currentItem?.uri}
        isPlaying={playbackState.isPlaying}
        hasMore={hasMoreTracks}
        isFetchingMore={isFetchingMoreTracks}
        onLoadMore={onLoadMoreTracks}
        onTrackSelected={(track) => onSelectTrack?.(track)}
      />
    {/if}
  </ScrollArea>
  <Playback
    class="col-span-2"
    {playbackState}
    {hasActiveDevice}
    {supportsVolume}
    {onPreviousTrack}
    {onPlayPause}
    {onNextTrack}
    {onSeek}
    {onVolumeChange}
    {onToggleShuffle}
    {onSwitchRepeatMode}
  />
  <Devices
    class="col-span-2"
    playerDeviceId={deviceId}
    {devices}
    isLoading={isLoadingDevices}
    {transferringDeviceId}
    onActivate={(targetDeviceId) => onActivateDevice?.(targetDeviceId)}
    onRefresh={onRefreshDevices}
    onOpenChange={onDevicesOpenChange}
  />
</div>

<style>
  .music-player {
    grid-template-columns: 0.5fr 1fr;
    grid-template-rows: 1fr auto auto;
  }
</style>
