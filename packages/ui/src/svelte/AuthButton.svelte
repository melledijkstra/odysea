<script lang="ts">
  import type { Component } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import Button from './Button.svelte'
  import {
    IconGithub,
    IconGoogle,
    IconGoogleHealth,
    IconSpotify,
    type BrandIconProps,
  } from './icons/index.ts'

  export type AuthProviderVariant =
    'google' | 'github' | 'spotify' | 'google-health'

  export type AuthButtonProps = {
    provider: AuthProviderVariant
    label?: string
  } & HTMLButtonAttributes

  const providerConfig: Record<
    AuthProviderVariant,
    { label: string; classes: string[]; icon: Component<BrandIconProps> }
  > = {
    google: {
      label: 'Google',
      icon: IconGoogle,
      classes: [
        'bg-google hover:bg-google/80 focus:ring-4 focus:outline-hidden focus:ring-google/50 dark:focus:ring-google/55',
      ],
    },
    spotify: {
      label: 'Spotify',
      icon: IconSpotify,
      classes: [
        'bg-spotify hover:bg-spotify/80 focus:ring-4 focus:outline-hidden focus:ring-spotify/50 dark:focus:ring-spotify/55',
      ],
    },
    github: {
      label: 'GitHub',
      icon: IconGithub,
      classes: [
        'bg-gray-800 hover:bg-gray-900 focus:ring-4 focus:outline-hidden focus:ring-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 dark:focus:ring-gray-700 dark:border-gray-700',
      ],
    },
    'google-health': {
      label: 'Google Health',
      icon: IconGoogleHealth,
      classes: [
        'bg-google-health hover:bg-google-health/80 focus:ring-4 focus:outline-hidden focus:ring-google-health/50 dark:bg-google-health dark:hover:bg-google-health/80 dark:focus:ring-zinc-600 dark:border-zinc-400',
      ],
    },
  }

  const { provider, label, children, ...props }: AuthButtonProps = $props()

  const config = $derived(providerConfig[provider])
  const ProviderIcon = $derived(config.icon)
</script>

<Button
  {...props}
  class={[
    'flex flex-row items-center justify-center gap-2',
    'disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:focus:ring-gray-300 dark:disabled:focus:ring-gray-700 disabled:cursor-auto',
    config.classes,
    props.class,
  ]}
>
  <ProviderIcon />
  {#if children}
    {@render children()}
  {:else}
    {label ?? config.label}
  {/if}
</Button>
