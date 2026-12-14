import { defineProject, mergeConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import path from 'node:path'
import baseConfig from '@melledijkstra/config/vitest/base.ts'

export default mergeConfig(
  baseConfig,
  defineProject({
    plugins: [
      svelte({
        dynamicCompileOptions: () => ({ generate: 'client' }),
      }),
    ],
    resolve: {
      conditions: ['browser'],
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    test: {
      environment: 'jsdom',
      pool: 'vmThreads',
      setupFiles: ['./test-setup.ts'],
      exclude: ['**/node_modules/**', '**/dist/**', '**/tests/e2e/**'],
      server: {
        deps: {
          inline: [
            /@melledijkstra\/ui/,
            /bits-ui/,
            /runed/,
            /@tanstack\/svelte-query/,
          ],
        },
      },
    },
  })
)
