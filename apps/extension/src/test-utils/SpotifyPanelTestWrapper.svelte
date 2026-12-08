<script lang="ts">
  import { untrack } from 'svelte'
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query'
  import { Popover } from 'bits-ui'
  import type { PlaybackState } from 'MusicPlayer'
  import type { SpotifyController } from '@/controllers/SpotifyController'
  import SpotifyPanel from '@/modules/spotify/SpotifyPanel.svelte'

  const {
    playbackState,
    controller,
  }: {
    playbackState: PlaybackState
    controller: SpotifyController
  } = $props()

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  const reactivePlayback = $state(untrack(() => ({ ...playbackState })))
</script>

<QueryClientProvider client={queryClient}>
  <Popover.Root open={true}>
    <SpotifyPanel playbackState={reactivePlayback} {controller} />
  </Popover.Root>
</QueryClientProvider>
