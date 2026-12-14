<script lang="ts">
  import { Icon, PopPanel } from '@melledijkstra/ui/svelte'
  import SettingsMenu from '@/components/SettingsMenu.svelte'
  import { Popover } from 'bits-ui'
  import { mdiTuneVertical } from '@mdi/js'
</script>

<Popover.Root>
  <Popover.Trigger
    class={[
      'text-white/70 hover:text-white',
      'block cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden rounded-sm',
    ]}
    aria-label="Settings"
    title="Settings"
  >
    <Icon path={mdiTuneVertical} size={36} />
  </Popover.Trigger>
  <PopPanel panelProps={{ size: 'large', nopadding: true }}>
    <SettingsMenu />
  </PopPanel>
</Popover.Root>
