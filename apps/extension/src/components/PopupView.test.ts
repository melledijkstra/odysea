import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BREAK_POMODORO_STATE,
  IDLE_WORK_POMODORO_STATE,
  RUNNING_WORK_POMODORO_STATE,
  SAMPLE_CITY,
} from '@/fixtures/pomodoro'
import PopupView from './PopupView.svelte'

describe('PopupView', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  it('renders the extension logo, title, and optional city', () => {
    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
        pomodoroState: IDLE_WORK_POMODORO_STATE,
        city: SAMPLE_CITY,
      },
    })
    flushSync()

    const logo = target.querySelector<HTMLImageElement>('img')
    expect(logo).not.toBeNull()
    expect(logo?.getAttribute('src')).toBe('/icons/icon48.png')
    expect(logo?.getAttribute('alt')).toBe('Mizu logo')
    expect(target.textContent).toContain('Mizu')
    expect(target.textContent).toContain(SAMPLE_CITY)

    unmount(component)
  })

  it('omits the location indicator when city is not provided', () => {
    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
        pomodoroState: IDLE_WORK_POMODORO_STATE,
      },
    })
    flushSync()

    expect(target.querySelector('[data-testid="popup-city"]')).toBeNull()

    unmount(component)
  })

  it('shows a loading spinner while pomodoroState is undefined', () => {
    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
      },
    })
    flushSync()

    expect(target.querySelector('[role="status"]')).not.toBeNull()
    expect(target.querySelector('[data-testid="pomodoro-timer"]')).toBeNull()

    unmount(component)
  })

  it('renders idle Pomodoro state and invokes onStartPomodoro when Start is clicked', () => {
    const onStartPomodoro = vi.fn()
    const onStopPomodoro = vi.fn()

    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
        pomodoroState: IDLE_WORK_POMODORO_STATE,
        onStartPomodoro,
        onStopPomodoro,
      },
    })
    flushSync()

    expect(
      target
        .querySelector('[data-testid="pomodoro-timer"]')
        ?.textContent?.trim()
    ).toBe('25:00')
    expect(target.textContent).toContain('Ready')

    const actionButton = target.querySelector<HTMLButtonElement>(
      '[data-testid="pomodoro-toggle"]'
    )
    expect(actionButton?.textContent?.trim()).toContain('Start')

    actionButton?.click()
    flushSync()

    expect(onStartPomodoro).toHaveBeenCalledTimes(1)
    expect(onStopPomodoro).not.toHaveBeenCalled()

    unmount(component)
  })

  it('renders running Pomodoro state and invokes onStopPomodoro when Stop is clicked', () => {
    const onStartPomodoro = vi.fn()
    const onStopPomodoro = vi.fn()

    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'focus',
        pomodoroState: RUNNING_WORK_POMODORO_STATE,
        onStartPomodoro,
        onStopPomodoro,
      },
    })
    flushSync()

    expect(
      target
        .querySelector('[data-testid="pomodoro-timer"]')
        ?.textContent?.trim()
    ).toBe('18:42')
    expect(target.textContent).toContain('Running')

    const actionButton = target.querySelector<HTMLButtonElement>(
      '[data-testid="pomodoro-toggle"]'
    )
    expect(actionButton?.textContent?.trim()).toContain('Stop')

    actionButton?.click()
    flushSync()

    expect(onStopPomodoro).toHaveBeenCalledTimes(1)
    expect(onStartPomodoro).not.toHaveBeenCalled()

    unmount(component)
  })

  it('invokes onSwitchPomodoroMode when switching between Work and Break', () => {
    const onSwitchPomodoroMode = vi.fn()

    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
        pomodoroState: BREAK_POMODORO_STATE,
        onSwitchPomodoroMode,
      },
    })
    flushSync()

    const workButton = target.querySelector<HTMLButtonElement>(
      '[data-testid="pomodoro-mode-work"]'
    )
    const breakButton = target.querySelector<HTMLButtonElement>(
      '[data-testid="pomodoro-mode-break"]'
    )

    expect(workButton?.getAttribute('aria-pressed')).toBe('false')
    expect(breakButton?.getAttribute('aria-pressed')).toBe('true')

    workButton?.click()
    flushSync()
    expect(onSwitchPomodoroMode).toHaveBeenCalledWith('work')

    breakButton?.click()
    flushSync()
    expect(onSwitchPomodoroMode).toHaveBeenCalledWith('break')

    unmount(component)
  })

  it('reflects active appMode and invokes onChangeAppMode when a mode button is clicked', () => {
    const onChangeAppMode = vi.fn()

    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'focus',
        pomodoroState: IDLE_WORK_POMODORO_STATE,
        onChangeAppMode,
      },
    })
    flushSync()

    const defaultBtn = target.querySelector<HTMLButtonElement>(
      '[data-testid="app-mode-default"]'
    )
    const focusBtn = target.querySelector<HTMLButtonElement>(
      '[data-testid="app-mode-focus"]'
    )
    const breathingBtn = target.querySelector<HTMLButtonElement>(
      '[data-testid="app-mode-breathing"]'
    )

    expect(defaultBtn?.getAttribute('aria-pressed')).toBe('false')
    expect(focusBtn?.getAttribute('aria-pressed')).toBe('true')
    expect(breathingBtn?.getAttribute('aria-pressed')).toBe('false')

    breathingBtn?.click()
    flushSync()
    expect(onChangeAppMode).toHaveBeenCalledWith('breathing')

    defaultBtn?.click()
    flushSync()
    expect(onChangeAppMode).toHaveBeenCalledWith('default')

    unmount(component)
  })

  it('invokes onOpenNewTab when Open New Tab button is clicked', () => {
    const onOpenNewTab = vi.fn()

    const component = mount(PopupView, {
      target,
      props: {
        appMode: 'default',
        pomodoroState: IDLE_WORK_POMODORO_STATE,
        onOpenNewTab,
      },
    })
    flushSync()

    const newTabBtn = target.querySelector<HTMLButtonElement>(
      '[data-testid="open-new-tab"]'
    )
    expect(newTabBtn).not.toBeNull()

    newTabBtn?.click()
    flushSync()

    expect(onOpenNewTab).toHaveBeenCalledTimes(1)

    unmount(component)
  })
})
