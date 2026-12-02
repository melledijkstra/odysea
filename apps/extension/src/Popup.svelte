<script lang="ts">
  import browser from 'webextension-polyfill'
  import { onMount } from 'svelte'
  import { appState, switchAppMode, type AppMode } from './app-state.svelte'
  import {
    getPomodoroState,
    startPomodoro,
    stateUpdate,
    stopPomodoro,
    switchMode,
  } from './modules/focus/messages'
  import type { Mode, PomodoroState } from './modules/focus/types'
  import PopupView from './components/PopupView.svelte'

  let pomodoroState = $state<PomodoroState>()

  onMount(() => {
    const unsubscribe = stateUpdate.on((state) => {
      pomodoroState = state
    })

    getPomodoroState.send().then((state) => {
      pomodoroState = state
    })

    return () => {
      unsubscribe()
    }
  })

  function handleStartPomodoro() {
    startPomodoro.send()
  }

  function handleStopPomodoro() {
    stopPomodoro.send()
  }

  function handleSwitchPomodoroMode(mode: Mode) {
    switchMode.send(mode)
  }

  function handleChangeAppMode(mode: AppMode) {
    switchAppMode(mode)
  }

  function handleOpenNewTab() {
    browser.tabs.create({ url: '/index.html' })
  }
</script>

<PopupView
  {pomodoroState}
  appMode={appState.mode}
  city={appState.geolocation?.city}
  onStartPomodoro={handleStartPomodoro}
  onStopPomodoro={handleStopPomodoro}
  onSwitchPomodoroMode={handleSwitchPomodoroMode}
  onChangeAppMode={handleChangeAppMode}
  onOpenNewTab={handleOpenNewTab}
/>
