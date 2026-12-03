<script lang="ts">
  import { loadModule, type ModuleID } from '@/modules'
  import { settingsStore } from '@/settings/index.svelte'

  $effect(() => {
    const enabledModuleIds = Object.entries(settingsStore.modules)
      .filter(([, enabled]) => enabled)
      .map(([name]) => name as ModuleID)

    Promise.allSettled(enabledModuleIds.map((id) => loadModule(id)))
  })
</script>
