<script lang="ts">
  import {
    minutes,
    onPageVisible,
    repeatEvery,
    seconds,
  } from '@melledijkstra/toolbox'
  import {
    calculateTimeToLive,
    type TimeToLiveResult,
    type TimeToLiveUnit,
  } from '@/utils/timeToLive'

  interface Props {
    birthDate: string
    lifeExpectancyYears: number
    unit: TimeToLiveUnit
    locale?: string
  }

  const ONE_SECOND = seconds(1)
  const ONE_MINUTE = minutes(1)

  const { birthDate, lifeExpectancyYears, unit, locale }: Props = $props()

  let ttlResult = $state<TimeToLiveResult | null>(null)

  $effect(() => {
    const currentBirthDate = birthDate
    const currentLifeExpectancy = lifeExpectancyYears
    const currentUnit = unit
    const currentLocale = locale

    const updateTtl = () => {
      ttlResult = calculateTimeToLive({
        birthDate: currentBirthDate,
        lifeExpectancyYears: currentLifeExpectancy,
        unit: currentUnit,
        locale: currentLocale,
      })
    }

    const initialResult = calculateTimeToLive({
      birthDate: currentBirthDate,
      lifeExpectancyYears: currentLifeExpectancy,
      unit: currentUnit,
      locale: currentLocale,
    })
    ttlResult = initialResult

    if (!initialResult) {
      return
    }

    const tickInterval = currentUnit === 'seconds' ? ONE_SECOND : ONE_MINUTE
    const cancelTick = repeatEvery(updateTtl, tickInterval)
    const cleanupVisibility = onPageVisible(updateTtl)

    return () => {
      cancelTick()
      cleanupVisibility()
    }
  })
</script>

<span
  class={[
    'font-sans',
    'relative inline-flex flex-col items-center justify-center text-white antialiased drop-shadow-lg text-shadow-lg/30',
    'before:absolute before:inset-[-0.1em] before:z-[-1] before:rounded-lg before:bg-black/10 before:blur-xl',
  ]}
>
  {#if ttlResult !== null}
    <span class="text-6xl leading-none font-normal tabular-nums sm:text-8xl">
      {ttlResult.formattedValue}
    </span>
    {#if ttlResult.unitLabel}
      <span
        class="mt-2 text-lg font-medium tracking-widest text-white/85 uppercase sm:text-2xl"
      >
        {ttlResult.unitLabel} to live
      </span>
    {/if}
  {:else}
    <span class="text-4xl leading-tight font-normal sm:text-6xl">
      Set birth date
    </span>
    <span class="mt-2 text-base font-medium text-white/80 sm:text-lg">
      Configure Time to Live in Settings
    </span>
  {/if}
</span>
