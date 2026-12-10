<script lang="ts">
  import browser from 'webextension-polyfill'
  import { Timer, minutes } from '@melledijkstra/toolbox'
  import { onMount } from 'svelte'
  import {
    getPomodoroState,
    pomodoroComplete,
    startPomodoro,
    stateUpdate,
    stopPomodoro,
    switchMode as switchPomodoroMode,
  } from './messages'
  import type { PomodoroState } from './types'
  import { resetTitle, setTitle } from '@/app-state.svelte'

  const { onMinutePassed } = $props()

  let pState = $state<PomodoroState>({
    mode: 'work',
    timeRemaining: 0,
    duration: 0,
    isRunning: false,
  })
  const audio = new Audio()
  const timeLeft = $derived(Timer.formatRemainingTime(pState.timeRemaining))

  $effect(() => {
    if (pState.isRunning) {
      setTitle(
        `${Timer.formatRemainingTime(pState.timeRemaining)} - ${pState.mode}`
      )
    } else {
      resetTitle()
    }
  })

  function onStateUpdate(state: PomodoroState) {
    // pState.timeRemaining is in milliseconds
    const durationMinutes = Math.floor(state.duration / minutes(1))
    const oldMinutes = Math.floor(pState.timeRemaining / minutes(1))
    const newMinutes = Math.floor(state.timeRemaining / minutes(1))
    if (oldMinutes !== durationMinutes && oldMinutes > newMinutes) {
      onMinutePassed()
    }
    pState = state
  }

  function start() {
    startPomodoro.send()
  }

  function stop() {
    stopPomodoro.send()
  }

  function onComplete() {
    audio.play()
  }

  function switchMode() {
    if (pState.mode === 'work') {
      switchPomodoroMode.send('break')
    } else {
      switchPomodoroMode.send('work')
    }
  }

  onMount(() => {
    audio.src = browser.runtime.getURL('audio/happy-bell.wav')
    const offStateUpdate = stateUpdate.on(onStateUpdate)
    const offComplete = pomodoroComplete.on(onComplete)

    getPomodoroState
      .send()
      .then((state) => {
        pState = state
      })
      .catch((error) => {
        console.error('Failed to get pomodoro state:', error)
      })

    return () => {
      offStateUpdate()
      offComplete()
    }
  })
</script>

<div class="flex flex-col gap justify-center items-center">
  <span class="capitalize">{pState.mode}</span>
  <span>{timeLeft}</span>
  <div class="flex flex-row gap-2 mt-2">
    <button
      onclick={pState.isRunning ? stop : start}
      class="text-white px-3 py-1 bg-gray-500 hover:bg-gray-400 rounded-lg"
    >
      {pState.isRunning ? 'Stop' : 'Start'}
    </button>
    <button
      onclick={switchMode}
      class="text-white px-3 py-1 bg-gray-500 hover:bg-gray-400 rounded-lg"
    >
      {pState.mode === 'work' ? 'Break' : 'Work'}
    </button>
  </div>
</div>
