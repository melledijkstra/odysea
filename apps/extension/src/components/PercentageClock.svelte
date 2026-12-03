<script lang="ts">
  import {
    getTimePercentage,
    minutes,
    onPageVisible,
    repeatEvery,
  } from '@melledijkstra/toolbox'
  import ClockDisplay from '@/components/ClockDisplay.svelte'

  const ONE_MINUTE = minutes(1)

  let percentage = $state('')

  $effect(() => {
    const updatePercentage = () => {
      percentage = getTimePercentage()
    }

    updatePercentage()
    const cancelTick = repeatEvery(updatePercentage, ONE_MINUTE)
    const cleanupVisibility = onPageVisible(updatePercentage)

    return () => {
      cancelTick()
      cleanupVisibility()
    }
  })
</script>

<ClockDisplay value={percentage} />
