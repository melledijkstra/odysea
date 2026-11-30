import type { Preview } from '@storybook/svelte'
import sharedPreview from '@melledijkstra/config/storybook/preview.ts'

// import global styles
import '../src/styles.css'

const preview: Preview = {
  ...sharedPreview,
}

export default preview
