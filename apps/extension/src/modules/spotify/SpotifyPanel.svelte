<script lang="ts">
  import { SpotifyController } from '@/controllers/SpotifyController'
  import MusicPlayer from '@/components/musicplayer/MusicPlayer.svelte'
  import { spotifyState } from './spotify.state.svelte'
  import { authState } from '@/oauth2/auth.state.svelte'
  import { AuthButton, PopPanel } from '@melledijkstra/ui/svelte'
  import type { PlaybackState } from 'MusicPlayer'

  const {
    playbackState,
    controller,
  }: {
    playbackState: PlaybackState
    controller: SpotifyController
  } = $props()

  async function authenticate() {
    const token = await controller.auth.getAuthToken(true)
    if (token) {
      controller.syncState()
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
      state={playbackState}
      {controller}
      deviceId={spotifyState.deviceId}
      devices={spotifyState.devices}
      isLoadingDevices={spotifyState.isLoadingDevices}
      transferringDeviceId={spotifyState.transferringDeviceId}
    />
  {/if}
</PopPanel>
