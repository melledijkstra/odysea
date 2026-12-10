import type { StorybookConfig } from '@storybook/svelte-vite'

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.@(js|ts|svelte)', '../stories/**/*.mdx'],
  addons: [],
  framework: '@storybook/svelte-vite',
}

export default config
