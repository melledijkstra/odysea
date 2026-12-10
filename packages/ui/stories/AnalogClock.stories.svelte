<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import AnalogClock from '@/svelte/AnalogClock.svelte'

  const { Story } = defineMeta({
    title: 'Atoms/AnalogClock',
    component: AnalogClock,
  })
</script>

<Story name="Default" />
