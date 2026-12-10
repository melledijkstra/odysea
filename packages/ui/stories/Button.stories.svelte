<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import Button from '@/svelte/Button.svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Buttons/Normal',
    component: Button,
  })
</script>

<Story name="Default">Simple Button</Story>

<Story name="Outline" args={{ outline: true }}>Outline Button</Story>
