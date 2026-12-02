import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import browser from '@/mocks/webextension-polyfill'
import { appState } from '@/app-state.svelte'
import {
  getPomodoroState,
  startPomodoro,
  stateUpdate,
  stopPomodoro,
  switchMode,
} from '@/modules/focus/messages'
import type { PomodoroState } from '@/modules/focus/types'
import {
  BREAK_POMODORO_STATE,
  IDLE_WORK_POMODORO_STATE,
  RUNNING_WORK_POMODORO_STATE,
} from '@/fixtures/pomodoro'
import Popup from './Popup.svelte'

describe('Popup', () => {
  let target: HTMLDivElement
  let stateUpdateListener: ((state: PomodoroState) => void) | undefined
  let unsubscribeMock: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
    localStorage.clear()
    appState.mode = 'default'
    appState.geolocation = undefined

    stateUpdateListener = undefined
    unsubscribeMock = vi.fn()

    vi.spyOn(getPomodoroState, 'send').mockResolvedValue(
      IDLE_WORK_POMODORO_STATE
    )
    vi.spyOn(startPomodoro, 'send').mockResolvedValue()
    vi.spyOn(stopPomodoro, 'send').mockResolvedValue()
    vi.spyOn(switchMode, 'send').mockResolvedValue(true)
    vi.spyOn(stateUpdate, 'on').mockImplementation((callback) => {
      stateUpdateListener = callback
      return unsubscribeMock
    })
    browser.tabs.create.mockClear()
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  async function flushMicrotasks() {
    await Promise.resolve()
    await Promise.resolve()
    flushSync()
  }

  it('loads initial Pomodoro state via getPomodoroState and subscribes to live stateUpdate', async () => {
    const component = mount(Popup, { target })
    await flushMicrotasks()

    expect(getPomodoroState.send).toHaveBeenCalledTimes(1)
    expect(stateUpdate.on).toHaveBeenCalledTimes(1)
    expect(
      target
        .querySelector('[data-testid="pomodoro-timer"]')
        ?.textContent?.trim()
    ).toBe('25:00')

    stateUpdateListener?.(RUNNING_WORK_POMODORO_STATE)
    flushSync()

    expect(
      target
        .querySelector('[data-testid="pomodoro-timer"]')
        ?.textContent?.trim()
    ).toBe('18:42')
    expect(target.textContent).toContain('Running')

    unmount(component)
    expect(unsubscribeMock).toHaveBeenCalledTimes(1)
  })

  it('forwards Pomodoro controls to startPomodoro, stopPomodoro, and switchMode messages', async () => {
    const component = mount(Popup, { target })
    await flushMicrotasks()

    // Start when idle
    target
      .querySelector<HTMLButtonElement>('[data-testid="pomodoro-toggle"]')
      ?.click()
    flushSync()
    expect(startPomodoro.send).toHaveBeenCalledTimes(1)

    // Switch mode to break
    target
      .querySelector<HTMLButtonElement>('[data-testid="pomodoro-mode-break"]')
      ?.click()
    flushSync()
    expect(switchMode.send).toHaveBeenCalledWith('break')

    // Simulate running state update, then click Stop
    stateUpdateListener?.(BREAK_POMODORO_STATE)
    flushSync()

    target
      .querySelector<HTMLButtonElement>('[data-testid="pomodoro-toggle"]')
      ?.click()
    flushSync()
    expect(stopPomodoro.send).toHaveBeenCalledTimes(1)

    unmount(component)
  })

  it('updates appState.mode and persists it when switching homepage mode', async () => {
    const component = mount(Popup, { target })
    await flushMicrotasks()

    target
      .querySelector<HTMLButtonElement>('[data-testid="app-mode-focus"]')
      ?.click()
    flushSync()

    expect(appState.mode).toBe('focus')
    expect(localStorage.getItem('appMode')).toBe('focus')

    target
      .querySelector<HTMLButtonElement>('[data-testid="app-mode-breathing"]')
      ?.click()
    flushSync()

    expect(appState.mode).toBe('breathing')
    expect(localStorage.getItem('appMode')).toBe('breathing')

    unmount(component)
  })

  it('opens a new tab pointing to /index.html when clicking Open New Tab', async () => {
    const component = mount(Popup, { target })
    await flushMicrotasks()

    target
      .querySelector<HTMLButtonElement>('[data-testid="open-new-tab"]')
      ?.click()
    flushSync()

    expect(browser.tabs.create).toHaveBeenCalledWith({ url: '/index.html' })

    unmount(component)
  })
})
