<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import { DotCalendar } from '@melledijkstra/ui/svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Calendar/DotCalendar',
    component: DotCalendar,
  })
</script>

<Story name="Default">
  <DotCalendar />
</Story>
