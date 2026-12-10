<script module lang="ts">
  import { defineMeta } from '@storybook/svelte-vite'
  import { AuthButton } from '@melledijkstra/ui/svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Buttons/Auth',
    component: AuthButton,
    argTypes: {
      children: {
        control: {
          type: 'text',
        },
      },
      provider: {
        control: {
          type: 'select',
          options: ['google', 'github', 'spotify'],
        },
      },
    },
  })
</script>

<Story name="Google" args={{ provider: 'google' }} />

<Story name="Spotify" args={{ provider: 'spotify' }} />

<Story name="Google (disabled)" args={{ provider: 'google', disabled: true }} />

<Story
  name="Spotify (disabled)"
  args={{ provider: 'spotify', disabled: true }}
/>
