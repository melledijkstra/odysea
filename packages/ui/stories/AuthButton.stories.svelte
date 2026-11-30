<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import AuthButton from '@/svelte/AuthButton.svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Buttons/Auth',
    component: AuthButton,
    argTypes: {
      provider: {
        control: { type: 'select' },
        options: ['google', 'github', 'spotify', 'google-health'],
      },
    },
  })
</script>

<Story name="Google" args={{ provider: 'google' }} />

<Story name="GitHub" args={{ provider: 'github' }} />

<Story name="Spotify" args={{ provider: 'spotify' }} />

<Story name="Google Health" args={{ provider: 'google-health' }} />

<Story
  name="Authenticated"
  args={{ provider: 'google', authenticated: true }}
/>

<Story name="Loading" args={{ provider: 'spotify', isLoading: true }} />

<Story name="Disabled" args={{ provider: 'google', disabled: true }} />
