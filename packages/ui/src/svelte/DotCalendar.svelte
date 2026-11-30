<script lang="ts">
  import type { ClassValue } from 'svelte/elements'

  export type DotCalendarProps = {
    weeks?: number
    days?: number
    data?: number[]
    colorClasses?: string[]
    class?: ClassValue
  }

  const defaultColorClasses = [
    'bg-gray-200 dark:bg-gray-700',
    'bg-green-100',
    'bg-green-300',
    'bg-green-500',
    'bg-green-700',
  ]

  const {
    weeks = 53,
    days = 7,
    data = [],
    colorClasses = defaultColorClasses,
    class: className,
  }: DotCalendarProps = $props()

  const weekIndices = $derived(Array.from({ length: weeks }, (_, i) => i))
  const dayIndices = $derived(Array.from({ length: days }, (_, i) => i))

  function getDotClass(weekIdx: number, dayIdx: number): string {
    const rawLevel = data[weekIdx * days + dayIdx] ?? 0
    const clampedLevel = Math.max(
      0,
      Math.min(Math.floor(rawLevel), colorClasses.length - 1)
    )
    return colorClasses[clampedLevel] ?? ''
  }
</script>

<div class={['overflow-x-auto p-4', className]}>
  <div class="flex gap-1">
    {#each weekIndices as weekIdx (weekIdx)}
      <div class="flex flex-col gap-1">
        {#each dayIndices as dayIdx (dayIdx)}
          <div
            data-dot
            class={['w-3.5 h-3.5 rounded-sm', getDotClass(weekIdx, dayIdx)]}
          ></div>
        {/each}
      </div>
    {/each}
  </div>
</div>
