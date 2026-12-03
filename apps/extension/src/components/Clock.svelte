<script lang="ts">
  import { AnalogClock } from '@melledijkstra/ui/svelte'
  import DigitalClock from '@/components/DigitalClock.svelte'
  import PercentageClock from '@/components/PercentageClock.svelte'
  import TimeToLiveClock from '@/components/TimeToLiveClock.svelte'
  import {
    CLOCK_MODES,
    settings,
    settingsStore,
    type ClockMode,
  } from '@/settings/index.svelte'
  import type { TimeToLiveUnit } from '@/utils/timeToLive'

  const props: {
    clockMode?: ClockMode
    ttlBirthDate?: string
    ttlLifeExpectancyYears?: number
    ttlUnit?: TimeToLiveUnit
  } = $props()

  let localMode = $state<ClockMode | undefined>(undefined)

  const mode = $derived<ClockMode>(
    localMode ?? props.clockMode ?? settingsStore.clock.mode
  )
  const ttlBirthDate = $derived(
    props.ttlBirthDate ?? settingsStore.clock.ttlBirthDate
  )
  const ttlLifeExpectancyYears = $derived(
    props.ttlLifeExpectancyYears ?? settingsStore.clock.ttlLifeExpectancyYears
  )
  const ttlUnit = $derived<TimeToLiveUnit>(
    props.ttlUnit ?? settingsStore.clock.ttlUnit
  )

  function toggleMode() {
    const nextIndex = (CLOCK_MODES.indexOf(mode) + 1) % CLOCK_MODES.length
    const nextMode = CLOCK_MODES[nextIndex]

    if (props.clockMode) {
      localMode = nextMode
      return
    }

    settingsStore.clock.mode = nextMode
    settings.saveSettingsToStorage()
  }
</script>

<button
  onclick={toggleMode}
  title="Toggle clock format"
  aria-label="Toggle clock format"
  class="clock inline-flex cursor-pointer items-center justify-center"
>
  {#if mode === 'analog'}
    <AnalogClock size={220} class="mb-4 drop-shadow-lg" />
  {:else if mode === 'ttl'}
    <TimeToLiveClock
      birthDate={ttlBirthDate}
      lifeExpectancyYears={ttlLifeExpectancyYears}
      unit={ttlUnit}
    />
  {:else if mode === 'percentage'}
    <PercentageClock />
  {:else}
    <DigitalClock />
  {/if}
</button>
