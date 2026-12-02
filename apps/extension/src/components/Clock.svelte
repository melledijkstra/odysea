<script lang="ts">
  import AnalogClock from '@melledijkstra/ui/svelte/AnalogClock.svelte'
  import {
    repeatEvery,
    getTime,
    getTimePercentage,
  } from '@melledijkstra/toolbox'
  import DigitalClock from '@/components/DigitalClock.svelte'
  import {
    CLOCK_MODES,
    settings,
    settingsStore,
    type ClockMode,
  } from '@/settings/index.svelte'
  import { onPageVisible } from '@/utils/visibility'

  const ONE_MINUTE = 60 * 1000 // in ms

  const props: { clockMode?: ClockMode } = $props()

  let localMode = $state<ClockMode | undefined>(undefined)
  let time = $state('')

  const mode = $derived<ClockMode>(
    localMode ?? props.clockMode ?? settingsStore.ui.clockMode
  )

  function toggleMode() {
    const nextIndex = (CLOCK_MODES.indexOf(mode) + 1) % CLOCK_MODES.length
    const nextMode = CLOCK_MODES[nextIndex]

    if (props.clockMode) {
      localMode = nextMode
      return
    }

    settingsStore.ui.clockMode = nextMode
    settings.saveSettingsToStorage()
  }

  $effect(() => {
    const currentMode = mode
    if (currentMode === 'analog') {
      return
    }

    const updateTime = () => {
      time = currentMode === 'time' ? getTime() : getTimePercentage()
    }

    updateTime()
    const cancelTick = repeatEvery(updateTime, ONE_MINUTE)
    const cleanupVisibility = onPageVisible(updateTime)

    return () => {
      cancelTick()
      cleanupVisibility()
    }
  })
</script>

<button
  onclick={toggleMode}
  title="Toggle clock format"
  aria-label="Toggle clock format"
  class="clock inline-flex cursor-pointer items-center justify-center"
>
  {#if mode === 'analog'}
    <AnalogClock size={220} class="mb-4 drop-shadow-lg" />
  {:else}
    <DigitalClock value={time} />
  {/if}
</button>
