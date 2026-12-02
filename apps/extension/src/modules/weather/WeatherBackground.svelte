<script lang="ts">
  import type { WeatherBackgroundVariant } from './types'
  import { resolveWeatherBackgroundVariant } from './weather-background'

  export type WeatherBackgroundProps = {
    iconId?: string
    observedAt?: number
    sunriseAt?: number
    sunsetAt?: number
  }

  const { iconId, observedAt, sunriseAt, sunsetAt }: WeatherBackgroundProps =
    $props()

  const uid = $props.id()

  const variant = $derived<WeatherBackgroundVariant>(
    resolveWeatherBackgroundVariant({
      iconId,
      observedAt,
      sunriseAt,
      sunsetAt,
    })
  )

  const GRADIENT_CLASSES: Record<WeatherBackgroundVariant, string> = {
    'clear-day':
      'bg-gradient-to-bl from-amber-300/30 via-sky-200/15 to-transparent dark:from-amber-400/20 dark:via-sky-400/10 dark:to-transparent',
    'clear-night':
      'bg-gradient-to-bl from-indigo-900/25 via-slate-800/12 to-transparent dark:from-indigo-500/25 dark:via-slate-900/25 dark:to-transparent',
    sunrise:
      'bg-gradient-to-tl from-amber-300/35 via-rose-300/20 to-sky-200/10 dark:from-amber-400/25 dark:via-rose-400/18 dark:to-indigo-500/10',
    sunset:
      'bg-gradient-to-tr from-orange-400/30 via-rose-400/18 to-indigo-400/15 dark:from-orange-500/25 dark:via-rose-500/18 dark:to-indigo-600/20',
    cloudy:
      'bg-gradient-to-b from-slate-400/22 via-slate-300/10 to-transparent dark:from-slate-400/18 dark:via-slate-500/8 dark:to-transparent',
    rain: 'bg-gradient-to-b from-slate-500/25 via-sky-500/12 to-slate-400/10 dark:from-slate-600/30 dark:via-sky-700/18 dark:to-slate-900/15',
    thunderstorm:
      'bg-gradient-to-b from-slate-700/28 via-indigo-900/18 to-slate-800/12 dark:from-indigo-950/45 dark:via-slate-900/30 dark:to-violet-950/20',
    snow: 'bg-gradient-to-b from-sky-200/30 via-slate-100/15 to-white/10 dark:from-sky-300/16 dark:via-slate-400/10 dark:to-transparent',
    fog: 'bg-gradient-to-b from-slate-300/30 via-slate-200/20 to-slate-300/15 dark:from-slate-400/20 dark:via-slate-500/12 dark:to-slate-600/10',
    default:
      'bg-gradient-to-br from-slate-300/12 via-transparent to-slate-400/8 dark:from-white/5 dark:via-transparent dark:to-white/3',
  }

  const RAIN_STREAKS: Array<{
    x: number
    y: number
    length: number
    opacity: number
  }> = [
    { x: 92, y: 18, length: 28, opacity: 0.14 },
    { x: 156, y: 52, length: 34, opacity: 0.12 },
    { x: 214, y: 24, length: 30, opacity: 0.16 },
    { x: 268, y: 68, length: 36, opacity: 0.15 },
    { x: 318, y: 16, length: 32, opacity: 0.2 },
    { x: 356, y: 48, length: 40, opacity: 0.22 },
    { x: 402, y: 22, length: 34, opacity: 0.24 },
    { x: 448, y: 58, length: 38, opacity: 0.2 },
    { x: 476, y: 20, length: 28, opacity: 0.18 },
    { x: 122, y: 148, length: 30, opacity: 0.1 },
    { x: 244, y: 162, length: 34, opacity: 0.12 },
    { x: 334, y: 138, length: 36, opacity: 0.16 },
    { x: 386, y: 174, length: 32, opacity: 0.15 },
    { x: 434, y: 146, length: 38, opacity: 0.18 },
    { x: 472, y: 192, length: 30, opacity: 0.14 },
    { x: 296, y: 256, length: 34, opacity: 0.12 },
    { x: 374, y: 274, length: 36, opacity: 0.14 },
    { x: 446, y: 264, length: 32, opacity: 0.15 },
  ]

  const NIGHT_STARS: Array<{
    cx: number
    cy: number
    r: number
    opacity: number
  }> = [
    { cx: 118, cy: 36, r: 1.2, opacity: 0.35 },
    { cx: 184, cy: 64, r: 1.0, opacity: 0.28 },
    { cx: 246, cy: 28, r: 1.5, opacity: 0.42 },
    { cx: 292, cy: 76, r: 1.0, opacity: 0.25 },
    { cx: 336, cy: 42, r: 1.6, opacity: 0.48 },
    { cx: 372, cy: 96, r: 1.1, opacity: 0.32 },
    { cx: 468, cy: 118, r: 1.3, opacity: 0.38 },
    { cx: 412, cy: 148, r: 1.0, opacity: 0.24 },
    { cx: 278, cy: 132, r: 0.9, opacity: 0.22 },
    { cx: 454, cy: 196, r: 1.2, opacity: 0.26 },
  ]

  const SNOW_FLAKES: Array<{
    cx: number
    cy: number
    r: number
    opacity: number
  }> = [
    { cx: 88, cy: 34, r: 2.2, opacity: 0.34 },
    { cx: 148, cy: 78, r: 1.6, opacity: 0.26 },
    { cx: 212, cy: 42, r: 2.6, opacity: 0.38 },
    { cx: 276, cy: 92, r: 1.8, opacity: 0.28 },
    { cx: 324, cy: 30, r: 3.0, opacity: 0.42 },
    { cx: 374, cy: 68, r: 2.2, opacity: 0.36 },
    { cx: 428, cy: 38, r: 2.8, opacity: 0.44 },
    { cx: 468, cy: 84, r: 2.0, opacity: 0.34 },
    { cx: 116, cy: 158, r: 1.8, opacity: 0.22 },
    { cx: 242, cy: 176, r: 2.2, opacity: 0.26 },
    { cx: 348, cy: 152, r: 2.6, opacity: 0.32 },
    { cx: 414, cy: 184, r: 1.9, opacity: 0.28 },
    { cx: 464, cy: 162, r: 2.4, opacity: 0.3 },
    { cx: 308, cy: 268, r: 2.0, opacity: 0.22 },
    { cx: 392, cy: 286, r: 2.5, opacity: 0.26 },
    { cx: 452, cy: 254, r: 1.7, opacity: 0.24 },
  ]
</script>

<div
  aria-hidden="true"
  data-weather-background={variant}
  class={[
    'pointer-events-none select-none absolute inset-0 z-0 overflow-hidden',
    GRADIENT_CLASSES[variant],
  ]}
>
  {#if variant === 'clear-day'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <defs>
        <radialGradient id={`${uid}-sun`} cx="92%" cy="8%" r="58%">
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.42" />
          <stop offset="35%" stop-color="#fcd34d" stop-opacity="0.18" />
          <stop offset="72%" stop-color="#38bdf8" stop-opacity="0.06" />
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="400" fill={`url(#${uid}-sun)`} />
      <!-- Subtle corner sun orb and concentric halos -->
      <circle cx="468" cy="28" r="34" fill="#fbbf24" opacity="0.22" />
      <circle
        cx="468"
        cy="28"
        r="64"
        fill="none"
        stroke="#f59e0b"
        stroke-width="1.2"
        opacity="0.14"
      />
      <circle
        cx="468"
        cy="28"
        r="102"
        fill="none"
        stroke="#fbbf24"
        stroke-width="1"
        stroke-dasharray="4 8"
        opacity="0.12"
      />
      <!-- Soft sunbeams fanning from top-right -->
      <g stroke="#f59e0b" stroke-linecap="round" opacity="0.14">
        <line x1="422" y1="54" x2="352" y2="96" stroke-width="2" />
        <line x1="436" y1="74" x2="386" y2="146" stroke-width="1.5" />
        <line x1="458" y1="84" x2="438" y2="168" stroke-width="1.5" />
        <line x1="406" y1="30" x2="320" y2="38" stroke-width="1.5" />
      </g>
    </svg>
  {:else if variant === 'clear-night'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <defs>
        <radialGradient id={`${uid}-moon`} cx="86%" cy="16%" r="48%">
          <stop offset="0%" stop-color="#c7d2fe" stop-opacity="0.26" />
          <stop offset="45%" stop-color="#818cf8" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#312e81" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="400" fill={`url(#${uid}-moon)`} />
      <!-- Crescent moon in upper-right corner -->
      <path
        d="M446 30 A24 24 0 1 0 468 68 A19 19 0 1 1 446 30 Z"
        class="fill-indigo-400/30 dark:fill-indigo-200/35"
      />
      {#each NIGHT_STARS as star, idx (idx)}
        <circle
          cx={star.cx}
          cy={star.cy}
          r={star.r}
          opacity={star.opacity}
          class="fill-indigo-500 dark:fill-indigo-100"
        />
      {/each}
    </svg>
  {:else if variant === 'sunrise'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <defs>
        <radialGradient id={`${uid}-sunrise`} cx="82%" cy="94%" r="65%">
          <stop offset="0%" stop-color="#fb923c" stop-opacity="0.38" />
          <stop offset="38%" stop-color="#fda4af" stop-opacity="0.2" />
          <stop offset="75%" stop-color="#fcd34d" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#fcd34d" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="400" fill={`url(#${uid}-sunrise)`} />
      <!-- Rising sun arc and warm horizon rings -->
      <circle cx="412" cy="382" r="56" fill="#fb923c" opacity="0.2" />
      <circle
        cx="412"
        cy="382"
        r="96"
        fill="none"
        stroke="#fb7185"
        stroke-width="1.2"
        opacity="0.16"
      />
      <circle
        cx="412"
        cy="382"
        r="142"
        fill="none"
        stroke="#fbbf24"
        stroke-width="1"
        opacity="0.12"
      />
      <path
        d="M0 364 Q180 342 360 356 T500 346 L500 400 L0 400 Z"
        fill="#fb923c"
        opacity="0.1"
      />
    </svg>
  {:else if variant === 'sunset'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <defs>
        <radialGradient id={`${uid}-sunset`} cx="22%" cy="92%" r="68%">
          <stop offset="0%" stop-color="#f97316" stop-opacity="0.36" />
          <stop offset="40%" stop-color="#fb7185" stop-opacity="0.2" />
          <stop offset="78%" stop-color="#818cf8" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#4f46e5" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="400" fill={`url(#${uid}-sunset)`} />
      <!-- Setting sun glow & dusk horizon band -->
      <circle cx="112" cy="378" r="58" fill="#f97316" opacity="0.2" />
      <circle
        cx="112"
        cy="378"
        r="102"
        fill="none"
        stroke="#fb7185"
        stroke-width="1.2"
        opacity="0.15"
      />
      <!-- Soft dusk cloud wisps -->
      <ellipse cx="380" cy="90" rx="8" ry="8" fill="#fb7185" opacity="0.12" />
      <ellipse cx="350" cy="80" rx="5" ry="5" fill="#a78bfa" opacity="0.12" />
    </svg>
  {:else if variant === 'cloudy'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <g class="fill-slate-500 opacity-15 dark:fill-slate-200 dark:opacity-10">
        <!-- Upper-right layered cloud silhouette -->
        <circle cx="382" cy="48" r="42" />
        <circle cx="426" cy="42" r="50" />
        <circle cx="472" cy="56" r="38" />
        <rect x="352" y="52" width="148" height="42" rx="21" />
      </g>
      <g class="fill-slate-400 opacity-15 dark:fill-slate-300 dark:opacity-8">
        <!-- Mid-right drifting cloud -->
        <circle cx="292" cy="92" r="28" />
        <circle cx="326" cy="84" r="36" />
        <circle cx="364" cy="94" r="26" />
        <rect x="272" y="94" width="112" height="28" rx="14" />
      </g>
      <g class="fill-slate-400 opacity-10 dark:fill-slate-200 dark:opacity-6">
        <!-- Subtle lower-left soft cloud -->
        <circle cx="64" cy="348" r="32" />
        <circle cx="104" cy="342" r="40" />
        <circle cx="144" cy="354" r="28" />
      </g>
    </svg>
  {:else if variant === 'rain'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <!-- Soft rain cloud canopy at top-right -->
      <g class="fill-slate-500 opacity-16 dark:fill-slate-300 dark:opacity-10">
        <circle cx="356" cy="24" r="42" />
        <circle cx="410" cy="18" r="52" />
        <circle cx="468" cy="28" r="44" />
      </g>
      <!-- Subtle angled raindrop streaks -->
      <g
        stroke-linecap="round"
        stroke-width="1.5"
        class="stroke-sky-600 dark:stroke-sky-300"
      >
        {#each RAIN_STREAKS as drop, idx (idx)}
          <line
            x1={drop.x}
            y1={drop.y}
            x2={drop.x - drop.length * 0.28}
            y2={drop.y + drop.length}
            opacity={drop.opacity}
          />
        {/each}
      </g>
    </svg>
  {:else if variant === 'thunderstorm'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <defs>
        <radialGradient id={`${uid}-storm`} cx="82%" cy="22%" r="45%">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.18" />
          <stop offset="45%" stop-color="#818cf8" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#312e81" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="400" fill={`url(#${uid}-storm)`} />
      <!-- Storm cloud bank -->
      <g class="fill-slate-700 opacity-20 dark:fill-slate-300 dark:opacity-12">
        <circle cx="336" cy="24" r="44" />
        <circle cx="394" cy="18" r="56" />
        <circle cx="458" cy="26" r="48" />
      </g>
      <!-- Subtle lightning bolt silhouette -->
      <path
        d="M416 44 L394 98 L412 98 L392 152 L434 86 L414 86 Z"
        class="fill-amber-400/25 dark:fill-amber-300/25"
      />
      <!-- Rain streaks -->
      <g
        stroke-linecap="round"
        stroke-width="1.4"
        class="stroke-indigo-500 dark:stroke-sky-300"
      >
        {#each RAIN_STREAKS.slice(0, 12) as drop, idx (idx)}
          <line
            x1={drop.x}
            y1={drop.y}
            x2={drop.x - drop.length * 0.32}
            y2={drop.y + drop.length}
            opacity={drop.opacity * 0.9}
          />
        {/each}
      </g>
    </svg>
  {:else if variant === 'snow'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full"
    >
      <!-- Scattered snow dots -->
      {#each SNOW_FLAKES as flake, idx (idx)}
        <circle
          cx={flake.cx}
          cy={flake.cy}
          r={flake.r}
          opacity={flake.opacity}
          class="fill-sky-400 dark:fill-sky-100"
        />
      {/each}
      <!-- Delicate crystal star accents in upper-right -->
      <g
        stroke-linecap="round"
        stroke-width="1.1"
        class="stroke-sky-500/30 dark:stroke-sky-100/30"
      >
        <g transform="translate(432 58)">
          <line x1="-7" y1="0" x2="7" y2="0" />
          <line x1="0" y1="-7" x2="0" y2="7" />
          <line x1="-5" y1="-5" x2="5" y2="5" />
          <line x1="-5" y1="5" x2="5" y2="-5" />
        </g>
        <g transform="translate(362 114) scale(0.75)">
          <line x1="-7" y1="0" x2="7" y2="0" />
          <line x1="0" y1="-7" x2="0" y2="7" />
          <line x1="-5" y1="-5" x2="5" y2="5" />
          <line x1="-5" y1="5" x2="5" y2="-5" />
        </g>
      </g>
    </svg>
  {:else if variant === 'fog'}
    <svg
      viewBox="0 0 500 400"
      preserveAspectRatio="xMidYMid slice"
      class="w-full h-full text-slate-400 dark:text-slate-200"
      aria-hidden="true"
    >
      <defs>
        <!-- Softens shapes into mist; generous bounds prevent filter clipping -->
        <filter id="fog-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="24" />
        </filter>

        <!-- Heavier blur for distant background depth -->
        <filter
          id="fog-blur-heavy"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation="40" />
        </filter>

        <!-- Ambient vertical haze -->
        <linearGradient id="ambient-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
          <stop offset="55%" stop-color="currentColor" stop-opacity="0.08" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0.22" />
        </linearGradient>

        <!-- Horizontal fade so fog bands don't terminate abruptly -->
        <linearGradient id="band-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
          <stop offset="25%" stop-color="currentColor" stop-opacity="1" />
          <stop offset="75%" stop-color="currentColor" stop-opacity="1" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Base atmospheric haze -->
      <rect width="500" height="400" fill="url(#ambient-haze)" />

      <!-- Distant, heavily diffused fog banks -->
      <g filter="url(#fog-blur-heavy)" class="opacity-20 dark:opacity-12">
        <ellipse cx="140" cy="110" rx="220" ry="55" fill="currentColor" />
        <ellipse cx="380" cy="190" rx="240" ry="65" fill="currentColor" />
        <ellipse cx="220" cy="310" rx="280" ry="70" fill="currentColor" />
      </g>

      <!-- Mid-ground layered misty bands -->
      <g filter="url(#fog-blur)" class="opacity-25 dark:opacity-15">
        <path
          fill="url(#band-fade)"
          d="M-40 90 Q120 60 260 95 T540 80 L540 140 Q370 165 230 130 T-40 145 Z"
        />
        <path
          fill="url(#band-fade)"
          opacity="0.75"
          d="M-40 200 Q160 175 320 210 T540 190 L540 255 Q350 280 190 240 T-40 260 Z"
        />
        <path
          fill="url(#band-fade)"
          opacity="0.6"
          d="M-40 300 Q140 275 290 310 T540 295 L540 370 Q350 385 180 355 T-40 365 Z"
        />
      </g>
    </svg>
  {/if}
</div>
