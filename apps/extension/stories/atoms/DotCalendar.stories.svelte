<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import { DotCalendar } from '@melledijkstra/ui/svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Calendar/DotCalendar',
    component: DotCalendar,
  })
</script>

<Story name="Default">
  <DotCalendar />
</Story>
