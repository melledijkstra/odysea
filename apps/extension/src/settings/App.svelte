<script lang="ts">
  import SettingsMenu from '@/components/SettingsMenu.svelte'
  import { settings } from './index.svelte'
  import { authState } from '@/oauth2/auth.state.svelte'

  const initPromise = (async () => {
    await settings.initialize()
    await authState.initialize()
  })()
</script>

<div class="bg-white text-gray-900 dark:bg-black dark:text-white min-h-screen">
  <div class="container mx-auto p-5">
    <h1 class="text-4xl my-4 font-bold">Homepage Settings</h1>
    <hr class="border-gray-200 dark:border-gray-800" />
    {#await initPromise}
      <p class="text-lg mt-5">Loading settings...</p>
    {:then}
      <SettingsMenu />
    {/await}
  </div>
</div>
