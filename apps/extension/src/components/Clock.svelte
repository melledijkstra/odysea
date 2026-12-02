<script lang="ts">
  import { AnalogClock } from '@melledijkstra/ui/svelte'
  import {
    repeatEvery,
    getTime,
    getTimePercentage,
    onPageVisible,
    minutes,
  } from '@melledijkstra/toolbox'
  import DigitalClock from '@/components/DigitalClock.svelte'
  import TimeToLiveClock from '@/components/TimeToLiveClock.svelte'
  import {
    CLOCK_MODES,
    settings,
    settingsStore,
    type ClockMode,
  } from '@/settings/index.svelte'
  import {
    calculateTimeToLive,
    type TimeToLiveResult,
    type TimeToLiveUnit,
  } from '@/utils/timeToLive'

  const ONE_SECOND = 1000 // in ms
  const ONE_MINUTE = minutes(1)

  const props: {
    clockMode?: ClockMode
    ttlBirthDate?: string
    ttlLifeExpectancyYears?: number
    ttlUnit?: TimeToLiveUnit
  } = $props()

  let localMode = $state<ClockMode | undefined>(undefined)
  let time = $state('')
  let ttlResult = $state<TimeToLiveResult | null>(null)

  const mode = $derived<ClockMode>(
    localMode ?? props.clockMode ?? settingsStore.ui.clockMode
  )
  const ttlBirthDate = $derived(
    props.ttlBirthDate ?? settingsStore.ui.ttlBirthDate
  )
  const ttlLifeExpectancyYears = $derived(
    props.ttlLifeExpectancyYears ?? settingsStore.ui.ttlLifeExpectancyYears
  )
  const ttlUnit = $derived<TimeToLiveUnit>(
    props.ttlUnit ?? settingsStore.ui.ttlUnit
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

    if (currentMode === 'ttl') {
      const birthDate = ttlBirthDate
      const lifeExpectancyYears = ttlLifeExpectancyYears
      const unit = ttlUnit

      const updateTtl = () => {
        ttlResult = calculateTimeToLive({
          birthDate,
          lifeExpectancyYears,
          unit,
        })
      }

      const initialResult = calculateTimeToLive({
        birthDate,
        lifeExpectancyYears,
        unit,
      })
      ttlResult = initialResult

      if (!initialResult) {
        return
      }

      const tickInterval = unit === 'seconds' ? ONE_SECOND : ONE_MINUTE
      const cancelTick = repeatEvery(updateTtl, tickInterval)
      const cleanupVisibility = onPageVisible(updateTtl)

      return () => {
        cancelTick()
        cleanupVisibility()
      }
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
  {:else if mode === 'ttl'}
    <TimeToLiveClock
      value={ttlResult?.formattedValue ?? null}
      unitLabel={ttlResult?.unitLabel}
    />
  {:else}
    <DigitalClock value={time} />
  {/if}
</button>
