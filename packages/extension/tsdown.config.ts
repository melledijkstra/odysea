import { defineConfig } from 'tsdown'
import baseConfig from '@melledijkstra/config/tsdown/base.ts'

export default defineConfig([
  {
    ...baseConfig,
    entry: {
      index: 'src/index.ts',
    },
  },
  {
    ...baseConfig,
    entry: {
      testing: 'src/testing.ts',
    },
    format: ['esm'],
    clean: false,
  },
])
