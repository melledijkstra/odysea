<script lang="ts">
  import {
    getTime,
    minutes,
    onPageVisible,
    repeatEvery,
  } from '@melledijkstra/toolbox'
  import ClockDisplay from '@/components/ClockDisplay.svelte'

  const ONE_MINUTE = minutes(1)

  let time = $state('')

  $effect(() => {
    const updateTime = () => {
      time = getTime()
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

<ClockDisplay value={time} />
