<script lang="ts">
  import { SpotifyController } from '@/controllers/SpotifyController'
  import MusicPlayer from '@/components/musicplayer/MusicPlayer.svelte'
  import { spotifyState } from './spotify.state.svelte'
  import { TabLockStatus } from '@/utils/crossTabLock'
  import { authState } from '@/oauth2/auth.state.svelte'
  import { AuthButton, Button, PopPanel } from '@melledijkstra/ui/svelte'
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

  function retryTabLock() {
    controller.retryTabLock()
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
      state={playbackState}
      {controller}
      deviceId={spotifyState.deviceId}
      devices={spotifyState.devices}
      isLoadingDevices={spotifyState.isLoadingDevices}
      transferringDeviceId={spotifyState.transferringDeviceId}
    />
  {/if}
</PopPanel>
