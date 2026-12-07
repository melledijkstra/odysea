<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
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
      playbackState: { ...defaultPlaybackState },
      playlists,
      selectedPlaylist: playlists[0],
      tracks,
      devices,
      deviceId: devices[0].id,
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
        playbackState={interactivePlayback}
        {selectedPlaylist}
        onSelectPlaylist={(playlist) => {
          selectedPlaylist = playlist
        }}
        onSelectTrack={handleSelectTrack}
        onPlayPause={() => {
          interactivePlayback = {
            ...interactivePlayback,
            isPlaying: !interactivePlayback.isPlaying,
          }
        }}
        onSeek={(positionMs) => {
          interactivePlayback = {
            ...interactivePlayback,
            position_ms: positionMs,
          }
        }}
        onVolumeChange={(volume) => {
          interactivePlayback = {
            ...interactivePlayback,
            volume,
          }
        }}
        onToggleShuffle={(shuffle) => {
          interactivePlayback = {
            ...interactivePlayback,
            shuffle,
          }
        }}
        onSwitchRepeatMode={(repeatMode) => {
          interactivePlayback = {
            ...interactivePlayback,
            repeatMode,
          }
        }}
      />
    </Panel>
  {/snippet}
</Story>

<Story
  name="Loading"
  args={{
    isLoadingPlaylists: true,
    isLoadingTracks: true,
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
    playbackState: {
      ...defaultPlaybackState,
      currentItem: undefined,
      isPlaying: false,
    },
    devices: [],
    deviceId: undefined,
  }}
>
  {#snippet template(args)}
    <Panel nopadding size="large">
      <MusicPlayer {...args} />
    </Panel>
  {/snippet}
</Story>
