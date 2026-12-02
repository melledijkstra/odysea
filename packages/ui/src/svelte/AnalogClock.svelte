<script lang="ts">
  interface Props {
    size?: number
    class?: string
  }

  const { size = 300, class: className }: Props = $props()

  let hourHand: SVGPolygonElement | undefined
  let minuteHand: SVGPolygonElement | undefined
  let secondHand: SVGGElement | undefined

  const ticks = Array.from({ length: 60 }, (_, index) => ({
    angle: index * 6,
    isHour: index % 5 === 0,
  }))

  $effect(() => {
    let frameId = 0

    function updateClock() {
      const now = new Date()
      const secs = now.getSeconds() + now.getMilliseconds() / 1000
      const mins = now.getMinutes() + secs / 60
      const hrs = (now.getHours() % 12) + mins / 60

      hourHand?.setAttribute('transform', `rotate(${hrs * 30}, 150, 150)`)
      minuteHand?.setAttribute('transform', `rotate(${mins * 6}, 150, 150)`)
      secondHand?.setAttribute('transform', `rotate(${secs * 6}, 150, 150)`)

      frameId = requestAnimationFrame(updateClock)
    }

    frameId = requestAnimationFrame(updateClock)

    return () => {
      cancelAnimationFrame(frameId)
    }
  })

  // TODO: Incorporate this code and make it controllable via props
  // for different themes and styles.
  // {
  //   dark: {
  //     bg: '#0f172a', border: '#334155', tick: '#64748b',
  //     hour: '#f8fafc', minute: '#38bdf8', second: '#f43f5e', cap: '#f43f5e'
  //   },
  //   light: {
  //     bg: '#ffffff', border: '#1e293b', tick: '#94a3b8',
  //     hour: '#0f172a', minute: '#0284c7', second: '#dc2626', cap: '#dc2626'
  //   },
  //   cyberpunk: {
  //     bg: '#09090b', border: '#06b6d4', tick: '#ec4899',
  //     hour: '#a855f7', minute: '#06b6d4', second: '#facc15', cap: '#facc15'
  //   },
  //   luxury: {
  //     bg: '#050811', border: '#d97706', tick: '#f59e0b',
  //     hour: '#fbbf24', minute: '#fde68a', second: '#ef4444', cap: '#ef4444'
  //   }
  // }

  // sweeping or not sweeping logic
  // this should be controlled by a prop
  // Calculate smooth vs quartz angles
  // if (state.mode === 'sweep') {
  //   secs += ms / 1000;
  //   mins += secs / 60;
  //   hrs += mins / 60;
  // } else {
  //   mins += secs / 60;
  //   hrs += mins / 60;
  // }
</script>

<svg
  id="clock"
  viewBox="0 0 300 300"
  width={size}
  height={size}
  class={className}
>
  <defs>
    <linearGradient id="clock-bezel-outer" x1="15%" y1="5%" x2="85%" y2="95%">
      <stop offset="0%" stop-color="#e0e0e0" />
      <stop offset="50%" stop-color="#c9c9c9" />
      <stop offset="100%" stop-color="#b0b0b0" />
    </linearGradient>

    <linearGradient id="clock-bezel-inner" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#2a2a2a" />
      <stop offset="45%" stop-color="#5c5c5c" />
      <stop offset="85%" stop-color="#9e9e9e" />
      <stop offset="100%" stop-color="#bcbcbc" />
    </linearGradient>

    <radialGradient id="clock-dial" cx="50%" cy="48%" r="52%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="88%" stop-color="#f5f5f5" />
      <stop offset="100%" stop-color="#e3e3e3" />
    </radialGradient>

    <filter id="clock-hand-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow
        dx="0"
        dy="1.5"
        stdDeviation="1.5"
        flood-color="#000000"
        flood-opacity="0.18"
      />
    </filter>
  </defs>

  <!-- Outer brushed aluminum bezel -->
  <circle
    cx="150"
    cy="150"
    r="146"
    fill="url(#clock-bezel-outer)"
    stroke="#a3a3a3"
    stroke-width="1"
  />

  <!-- Recessed inner bezel rim -->
  <circle cx="150" cy="150" r="139" fill="url(#clock-bezel-inner)" />

  <!-- White dial face -->
  <circle cx="150" cy="150" r="135.5" fill="url(#clock-dial)" />

  <!-- Hour and minute tick marks -->
  <g id="ticks" fill="#141414">
    {#each ticks as tick (tick.angle)}
      {#if tick.isHour}
        <rect
          x="145.25"
          y="21"
          width="9.5"
          height="33"
          transform={`rotate(${tick.angle}, 150, 150)`}
        />
      {:else}
        <rect
          x="148.4"
          y="21"
          width="3.2"
          height="10.5"
          transform={`rotate(${tick.angle}, 150, 150)`}
        />
      {/if}
    {/each}
  </g>

  <!-- Clock hands -->
  <g id="hands" filter="url(#clock-hand-shadow)">
    <polygon
      bind:this={hourHand}
      id="hour"
      points="144,63 156,63 157.5,181 142.5,181"
      fill="#141414"
    />
    <polygon
      bind:this={minuteHand}
      id="minute"
      points="145.5,26 154.5,26 156.25,181 143.75,181"
      fill="#141414"
    />
    <g bind:this={secondHand} id="second" fill="#e01b16">
      <polygon points="148.2,69 151.8,69 152.2,194 147.8,194" />
      <circle cx="150" cy="69" r="14" />
    </g>
  </g>
</svg>
