<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import Quotes from '@/components/atoms/Quotes.svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Quotes',
    component: Quotes,
  })
</script>

<Story name="Default" />
