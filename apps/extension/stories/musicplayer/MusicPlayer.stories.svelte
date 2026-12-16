<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import MusicPlayer from '@/components/musicplayer/MusicPlayer.svelte'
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
      />
    </Panel>
  {/snippet}
</Story>

<Story
  name="Loading"
  args={{
    playlists: { items: playlists, selected: playlists[0], isLoading: true },
    tracks: { items: tracks, isLoading: true },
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
  }}
>
  {#snippet template(args)}
    <Panel nopadding size="large">
      <MusicPlayer {...args} />
    </Panel>
  {/snippet}
</Story>
