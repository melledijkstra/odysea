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
      label: {
        control: { type: 'text' },
      },
    },
  })
</script>

<Story
  name="Google"
  args={{ provider: 'google', label: 'Sign in with Google' }}
/>

<Story
  name="GitHub"
  args={{ provider: 'github', label: 'Sign in with GitHub' }}
/>

<Story
  name="Spotify"
  args={{ provider: 'spotify', label: 'Sign in with Spotify' }}
/>

<Story
  name="Google Health"
  args={{ provider: 'google-health', label: 'Sign in with Google Health' }}
/>

<Story
  name="Custom Label"
  args={{ provider: 'google', label: 'Revoke Connection' }}
/>

<Story
  name="Disabled"
  args={{ provider: 'spotify', label: 'Connecting...', disabled: true }}
/>
