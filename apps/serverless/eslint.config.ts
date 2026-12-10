import nodeConfig from '@melledijkstra/config/eslint/node.ts'
import { defineConfig } from 'eslint/config'

export default defineConfig([{ ignores: ['.wrangler/**'] }, ...nodeConfig])
