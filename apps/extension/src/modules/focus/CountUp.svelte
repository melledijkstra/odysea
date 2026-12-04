<script lang="ts">
  import { Button } from '@melledijkstra/ui/svelte'
  import { Timer, formatSeconds } from '@melledijkstra/toolbox'
  import { onMount } from 'svelte'

  interface Props {
    onMinutePassed: () => void
  }

  const { onMinutePassed }: Props = $props()

  let seconds = $state(0)
  const displaySeconds = $derived(formatSeconds(seconds))
  const timer = new Timer({
    duration: Infinity,
    interval: 1000,
  })

  function start() {
    timer.start()
  }

  function stop() {
    seconds = 0
    timer.stop()
  }

  onMount(() => {
    timer.on('tick', () => {
      if (seconds > 0 && seconds % 60 === 0) {
        onMinutePassed()
      }
      seconds++
    })

    return () => {
      timer.stop()
    }
  })
</script>

<div class="text-2xl text-white">
  <p>{displaySeconds}</p>

  <Button onclick={start}>start</Button>
  <Button onclick={stop}>stop</Button>
</div>
