<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import MusicPlayer, {
    type MusicPlayerSearchItem,
  } from '@/components/musicplayer/MusicPlayer.svelte'
  import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
  import { playlists } from '@/fixtures/musicplayer/playlists'
  import { tracks } from '@/fixtures/musicplayer/tracks'
  import { devices } from '@/fixtures/spotify/devices'
  import { Panel } from '@melledijkstra/ui/svelte'
  import type { PlaybackState, Playlist, Track } from 'MusicPlayer'

  const { Story } = defineMeta({
    title: 'Music Player/MusicPlayer',
    component: MusicPlayer,
    args: {
      playback: { state: { ...defaultPlaybackState } },
      playlists: { items: playlists, selected: playlists[0] },
      tracks: { items: tracks },
      devices: { items: devices, playerDeviceId: devices[0].id },
    },
  })
</script>

<script lang="ts">
  let interactivePlayback = $state<PlaybackState>({ ...defaultPlaybackState })
  let selectedPlaylist = $state<Playlist | null>(playlists[0] ?? null)
  let searchQuery = $state('')

  const searchItems = $derived.by<MusicPlayerSearchItem[]>(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) {
      return []
    }
    const matchingTracks = tracks.filter(
      (track) =>
        track.title.toLowerCase().includes(q) ||
        track.artist.name.toLowerCase().includes(q)
    )
    const matchingPlaylists = playlists.filter(
      (playlist) =>
        playlist.title.toLowerCase().includes(q) ||
        playlist.owner?.toLowerCase().includes(q)
    )
    return [...matchingTracks, ...matchingPlaylists]
  })

  function handleSelectTrack(track: Track) {
    interactivePlayback = {
      ...interactivePlayback,
      currentItem: track,
      isPlaying: true,
      position_ms: 0,
    }
  }
</script>

<Story name="Interactive">
  {#snippet template(args)}
    <Panel nopadding size="large">
      <MusicPlayer
        {...args}
        playback={{
          state: interactivePlayback,
          onPlayPause: () => {
            interactivePlayback = {
              ...interactivePlayback,
              isPlaying: !interactivePlayback.isPlaying,
            }
          },
          onSeek: (positionMs) => {
            interactivePlayback = {
              ...interactivePlayback,
              position_ms: positionMs,
            }
          },
          onVolumeChange: (volume) => {
            interactivePlayback = {
              ...interactivePlayback,
              volume,
            }
          },
          onToggleShuffle: (shuffle) => {
            interactivePlayback = {
              ...interactivePlayback,
              shuffle,
            }
          },
          onSwitchRepeatMode: (repeatMode) => {
            interactivePlayback = {
              ...interactivePlayback,
              repeatMode,
            }
          },
        }}
        playlists={{
          ...args.playlists,
          selected: selectedPlaylist,
          onSelect: (playlist) => {
            selectedPlaylist = playlist
          },
        }}
        tracks={{
          ...args.tracks,
          onSelect: handleSelectTrack,
        }}
        search={{
          query: searchQuery,
          items: searchItems,
          onQueryChange: (query) => {
            searchQuery = query
          },
          onClear: () => {
            searchQuery = ''
          },
          onSelectTrack: handleSelectTrack,
          onSelectPlaylist: (playlist) => {
            selectedPlaylist = playlist
          },
        }}
      />
    </Panel>
  {/snippet}
</Story>

<Story
  name="Loading"
  args={{
    playlists: { items: playlists, selected: playlists[0], isLoading: true },
    tracks: { items: tracks, isLoading: true },
    search: { query: 'lofi', items: [], isLoading: true },
  }}
>
  {#snippet template(args)}
    <Panel nopadding size="large">
      <MusicPlayer {...args} />
    </Panel>
  {/snippet}
</Story>

<Story
  name="No Active Device"
  args={{
    playback: {
      state: {
        ...defaultPlaybackState,
        currentItem: undefined,
        isPlaying: false,
      },
    },
    devices: { items: [], playerDeviceId: undefined },
    search: { query: '', items: [] },
  }}
>
  {#snippet template(args)}
    <Panel nopadding size="large">
      <MusicPlayer {...args} />
    </Panel>
  {/snippet}
</Story>
