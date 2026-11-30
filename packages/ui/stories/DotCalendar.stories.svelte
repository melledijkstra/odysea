<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import DotCalendar from '@/svelte/DotCalendar.svelte'

  // Seeded PRNG (mulberry32) so the story looks organically random like a GitHub
  // contribution graph without creating repeating modulo stripes.
  function createSeededRandom(seed: number) {
    let state = seed
    return () => {
      state = (state + 0x6d2b79f5) | 0
      let t = Math.imul(state ^ (state >>> 15), 1 | state)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const nextRandom = createSeededRandom(42)
  const sampleData = Array.from({ length: 53 * 7 }, () => {
    const r = nextRandom()
    if (r < 0.55) return 0
    if (r < 0.75) return 1
    if (r < 0.88) return 2
    if (r < 0.95) return 3
    return 4
  })

  const { Story } = defineMeta({
    title: 'Atoms/Calendar/DotCalendar',
    component: DotCalendar,
  })
</script>

<Story name="Default" args={{ data: sampleData }} />

<Story name="Empty" />

<Story name="Compact" args={{ weeks: 12, days: 7, data: sampleData }} />
