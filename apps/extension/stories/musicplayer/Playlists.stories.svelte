<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import Playlists from '@/components/musicplayer/Playlists.svelte'
  import { playlists } from '@/fixtures/musicplayer/playlists'

  const { Story } = defineMeta({
    title: 'Music Player/Playlists',
    component: Playlists,
    args: {
      playlists: playlists,
    },
  })
</script>

<Story name="Default" />

<Story
  name="Empty"
  args={{
    playlists: [],
  }}
/>
