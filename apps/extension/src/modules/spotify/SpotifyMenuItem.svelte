<script lang="ts">
  import { mdiSpotify } from '@mdi/js'
  import { Popover } from 'bits-ui'
  import { Icon } from '@melledijkstra/ui/svelte'
  import SpotifyPanel from './SpotifyPanel.svelte'
  import { SpotifyController } from '@/controllers/SpotifyController'
  import { MPState } from '@/components/musicplayer/state.svelte'
  import { authState } from '@/oauth2/auth.state.svelte'
  import { spotifyState } from './spotify.state.svelte'
  import { onMount, untrack } from 'svelte'

  const controller = $state<SpotifyController>(new SpotifyController(MPState))

  onMount(() => {
    const closePanel = () => {
      spotifyState.isPanelOpen = false
    }
    const handleBeforeUnload = () => {
      controller.destroy()
    }
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        authState.providers.spotify.isAuthenticated
      ) {
        if (spotifyState.tabLockStatus === 'held-by-other') {
          controller.retryTabLock()
        } else if (spotifyState.isPanelOpen) {
          controller.syncState()
        }
      }
    }

    window.addEventListener('app:close-panels', closePanel)
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    controller.initialize()

    return () => {
      window.removeEventListener('app:close-panels', closePanel)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      controller.destroy()
    }
  })

  $effect(() => {
    const isAuthenticated = authState.providers.spotify.isAuthenticated
    untrack(() => {
      controller.handleAuthChange(isAuthenticated)
    })
  })

  $effect(() => {
    const isOpen = spotifyState.isPanelOpen
    untrack(() => {
      if (isOpen) {
        controller.onPanelOpen()
      } else {
        controller.onPanelClose()
      }
    })
  })
</script>

<Popover.Root bind:open={spotifyState.isPanelOpen}>
  <Popover.Trigger
    class={[
      'dark:text-white/70 dark:hover:text-white text-zinc-500 hover:text-zinc-700',
      'block cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden rounded-sm',
    ]}
    aria-label="Spotify"
    title="Spotify"
  >
    <Icon path={mdiSpotify} size={36} />
  </Popover.Trigger>
  <SpotifyPanel playbackState={MPState.playback} {controller} />
</Popover.Root>
