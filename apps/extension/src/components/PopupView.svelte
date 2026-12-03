<script lang="ts">
  import { mdiMapMarkerOutline, mdiPlay, mdiStop } from '@mdi/js'
  import { Timer } from '@melledijkstra/toolbox'
  import { Icon, Spinner } from '@melledijkstra/ui/svelte'
  import type { Mode, PomodoroState } from '@/modules/focus/types'

  export type PopupViewProps = {
    pomodoroState?: PomodoroState
    city?: string
    logoSrc?: string
    onStartPomodoro?: () => void
    onStopPomodoro?: () => void
    onSwitchPomodoroMode?: (mode: Mode) => void
  }

  const {
    pomodoroState,
    city,
    logoSrc = '/icons/icon48.png',
    onStartPomodoro,
    onStopPomodoro,
    onSwitchPomodoroMode,
  }: PopupViewProps = $props()

  const POMODORO_MODES: ReadonlyArray<{ id: Mode; label: string }> = [
    { id: 'work', label: 'Work' },
    { id: 'break', label: 'Break' },
  ]

  const formattedTime = $derived(
    pomodoroState ? Timer.formatRemainingTime(pomodoroState.timeRemaining) : ''
  )

  const progressPercent = $derived.by(() => {
    if (!pomodoroState || pomodoroState.duration <= 0) return 0
    const elapsed = pomodoroState.duration - pomodoroState.timeRemaining
    return Math.min(100, Math.max(0, (elapsed / pomodoroState.duration) * 100))
  })
</script>

<div
  class="w-[340px] bg-zinc-950 text-zinc-100 font-sans text-base antialiased select-none"
>
  <!-- Header -->
  <header
    class="flex items-center gap-2.5 px-4 py-3.5 border-b border-white/10"
  >
    <img
      src={logoSrc}
      alt="Mizu logo"
      class="size-7 rounded-lg object-contain shrink-0"
    />
    <div class="min-w-0">
      <h1 class="text-sm font-semibold tracking-tight text-white leading-tight">
        Mizu
      </h1>
      {#if city}
        <p
          data-testid="popup-city"
          class="flex items-center gap-1 text-[11px] text-zinc-400 truncate mt-0.5"
          title={city}
        >
          <Icon path={mdiMapMarkerOutline} size={12} class="shrink-0" />
          <span class="truncate">{city}</span>
        </p>
      {/if}
    </div>
  </header>

  <main class="p-4">
    <!-- Pomodoro Card -->
    <section
      aria-label="Pomodoro Timer"
      class="rounded-xl bg-zinc-900/80 border border-white/10 p-4 space-y-3.5"
    >
      <div class="flex items-center justify-between gap-2">
        <h2
          class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
        >
          Pomodoro
        </h2>

        {#if pomodoroState}
          <span
            class={[
              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
              pomodoroState.isRunning
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-white/5 text-zinc-400 border border-white/10',
            ]}
          >
            <span
              class={[
                'size-1.5 rounded-full',
                pomodoroState.isRunning
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-zinc-500',
              ]}
            ></span>
            {pomodoroState.isRunning ? 'Running' : 'Ready'}
          </span>
        {/if}
      </div>

      {#if !pomodoroState}
        <div
          role="status"
          aria-label="Loading Pomodoro state"
          class="flex flex-col items-center justify-center gap-2 py-7 text-zinc-400"
        >
          <Spinner class="text-zinc-400" />
          <span class="text-xs">Loading timer…</span>
        </div>
      {:else}
        <!-- Mode Switcher -->
        <div
          role="group"
          aria-label="Pomodoro mode"
          class="grid grid-cols-2 gap-1 p-1 rounded-lg bg-black/40 border border-white/5"
        >
          {#each POMODORO_MODES as option (option.id)}
            <button
              type="button"
              data-testid={`pomodoro-mode-${option.id}`}
              aria-pressed={pomodoroState.mode === option.id}
              onclick={() => onSwitchPomodoroMode?.(option.id)}
              class={[
                'py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer',
                pomodoroState.mode === option.id
                  ? 'bg-zinc-800 text-white shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200',
              ]}
            >
              {option.label}
            </button>
          {/each}
        </div>

        <!-- Timer Display & Progress -->
        <div class="text-center py-1 space-y-2.5">
          <div
            data-testid="pomodoro-timer"
            class="text-4xl font-semibold tracking-tight tabular-nums text-white leading-none"
          >
            {formattedTime}
          </div>

          <div
            class="h-1.5 w-full rounded-full bg-white/10 overflow-hidden"
            aria-hidden="true"
          >
            <div
              class={[
                'h-full rounded-full transition-all duration-300',
                pomodoroState.mode === 'break'
                  ? 'bg-sky-400'
                  : 'bg-emerald-400',
              ]}
              style={`width: ${progressPercent}%`}
            ></div>
          </div>
        </div>

        <!-- Start / Stop Action -->
        <button
          type="button"
          data-testid="pomodoro-toggle"
          onclick={() => {
            if (pomodoroState.isRunning) {
              onStopPomodoro?.()
            } else {
              onStartPomodoro?.()
            }
          }}
          class={[
            'w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-sm font-semibold transition-colors cursor-pointer',
            pomodoroState.isRunning
              ? 'bg-rose-500/15 text-rose-200 border border-rose-500/30 hover:bg-rose-500/25'
              : 'bg-white text-zinc-950 hover:bg-zinc-200',
          ]}
        >
          <Icon path={pomodoroState.isRunning ? mdiStop : mdiPlay} size={16} />
          <span>{pomodoroState.isRunning ? 'Stop' : 'Start'}</span>
        </button>
      {/if}
    </section>
  </main>
</div>
