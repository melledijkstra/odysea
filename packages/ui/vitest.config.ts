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
      // bits-ui and its transitive helpers ship raw .svelte / .svelte.js files
      // using Svelte 5 runes; inlining ensures Vite's Svelte plugin compiles them
      // instead of Node loading them directly.
      server: {
        deps: {
          inline: [/bits-ui/, /runed/, /svelte-toolbelt/],
        },
      },
    },
  })
)
