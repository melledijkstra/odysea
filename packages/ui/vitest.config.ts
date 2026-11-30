import { defineProject, mergeConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import path from 'path'
import baseConfig from '@melledijkstra/config/vitest/base.ts'

export default mergeConfig(
  baseConfig,
  defineProject({
    plugins: [
      svelte({
        configFile: path.resolve(import.meta.dirname, './svelte.config.ts'),
      }),
    ],
    resolve: {
      conditions: ['browser'],
      alias: {
        '@/svelte': path.resolve(import.meta.dirname, './src/svelte'),
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./test-setup.ts'],
      server: {
        deps: {
          inline: [/bits-ui/, /runed/, /svelte-toolbelt/],
        },
      },
    },
  })
)
