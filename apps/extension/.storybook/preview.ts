import type { Preview } from '@storybook/svelte'
import sharedPreview from '@melledijkstra/config/storybook/preview.ts'
import '../src/app.css'

const preview: Preview = {
  ...sharedPreview,
}

export default preview
