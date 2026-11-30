<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import {
    IconGithub,
    IconGoogle,
    IconGoogleHealth,
    IconSpotify,
    IconUnsplash,
  } from '@/svelte/icons'

  const { Story } = defineMeta({
    title: 'Atoms/Icons/Brand Icons',
  })
</script>

<Story name="All Brand Icons">
  <div class="flex items-center gap-6 text-white">
    <div class="flex flex-col items-center gap-2">
      <IconGithub size={32} />
      <span class="text-xs">GitHub</span>
    </div>
    <div class="flex flex-col items-center gap-2">
      <IconGoogle size={32} class="text-google" />
      <span class="text-xs">Google</span>
    </div>
    <div class="flex flex-col items-center gap-2">
      <IconGoogleHealth size={32} />
      <span class="text-xs">Google Health</span>
    </div>
    <div class="flex flex-col items-center gap-2">
      <IconSpotify size={32} class="text-spotify" />
      <span class="text-xs">Spotify</span>
    </div>
    <div class="flex flex-col items-center gap-2">
      <IconUnsplash size={32} />
      <span class="text-xs">Unsplash</span>
    </div>
  </div>
</Story>
