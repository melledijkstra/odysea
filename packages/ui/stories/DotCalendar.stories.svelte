<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import DotCalendar from '@/svelte/DotCalendar.svelte'

  const sampleData = Array.from({ length: 53 * 7 }, (_, i) => {
    if (i % 17 === 0) return 4
    if (i % 11 === 0) return 3
    if (i % 7 === 0) return 2
    if (i % 3 === 0) return 1
    return 0
  })

  const { Story } = defineMeta({
    title: 'Atoms/Calendar/DotCalendar',
    component: DotCalendar,
  })
</script>

<Story name="Default" args={{ data: sampleData }} />

<Story name="Empty" />

<Story name="Compact" args={{ weeks: 12, days: 7, data: sampleData }} />
