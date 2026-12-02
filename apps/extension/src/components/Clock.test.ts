import { flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as toolbox from '@melledijkstra/toolbox'
import * as visibility from '@/utils/visibility'
import {
  DEFAULT_SETTINGS,
  settings,
  settingsStore,
} from '@/settings/index.svelte'
import Clock from './Clock.svelte'

describe('Clock', () => {
  let target: HTMLDivElement
  let cancelTickMock: ReturnType<typeof vi.fn<() => void>>
  let cleanupVisibilityMock: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)

    settingsStore.ui.clockMode = DEFAULT_SETTINGS.ui.clockMode

    cancelTickMock = vi.fn()
    cleanupVisibilityMock = vi.fn()

    vi.spyOn(toolbox, 'getTime').mockReturnValue('12:34')
    vi.spyOn(toolbox, 'getTimePercentage').mockReturnValue('52%')
    vi.spyOn(toolbox, 'repeatEvery').mockImplementation(() => cancelTickMock)
    vi.spyOn(visibility, 'onPageVisible').mockImplementation(
      () => cleanupVisibilityMock
    )
    vi.spyOn(settings, 'saveSettingsToStorage').mockResolvedValue()
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1)
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  it('cycles through time, percentage, and analog modes on click and saves to settings', () => {
    const component = mount(Clock, { target })
    flushSync()

    const button = target.querySelector<HTMLButtonElement>('button')
    expect(button?.textContent?.trim()).toBe('12:34')
    expect(target.querySelector('svg#clock')).toBeNull()

    // time -> percentage
    button?.click()
    flushSync()
    expect(settingsStore.ui.clockMode).toBe('percentage')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(1)
    expect(button?.textContent?.trim()).toBe('52%')

    // percentage -> analog
    button?.click()
    flushSync()
    expect(settingsStore.ui.clockMode).toBe('analog')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(2)
    const analogSvg = target.querySelector('svg#clock')
    expect(analogSvg).not.toBeNull()
    expect(analogSvg?.getAttribute('width')).toBe('220')
    expect(analogSvg?.getAttribute('height')).toBe('220')
    expect(analogSvg?.getAttribute('class')).toContain('drop-shadow-lg')
    expect(button?.className).not.toContain('before:blur-xl')

    // analog -> time
    button?.click()
    flushSync()
    expect(settingsStore.ui.clockMode).toBe('time')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(3)
    expect(target.querySelector('svg#clock')).toBeNull()
    expect(button?.textContent?.trim()).toBe('12:34')

    unmount(component)
  })

  it('pauses the digital timer in analog mode and resumes when switching back', () => {
    settingsStore.ui.clockMode = 'analog'

    const component = mount(Clock, { target })
    flushSync()

    expect(toolbox.repeatEvery).not.toHaveBeenCalled()
    expect(visibility.onPageVisible).not.toHaveBeenCalled()

    // Switch analog -> time
    const button = target.querySelector<HTMLButtonElement>('button')
    button?.click()
    flushSync()

    expect(toolbox.repeatEvery).toHaveBeenCalledTimes(1)
    expect(visibility.onPageVisible).toHaveBeenCalledTimes(1)

    // Switch time -> percentage -> analog (pauses again)
    button?.click()
    flushSync()
    button?.click()
    flushSync()

    expect(cancelTickMock).toHaveBeenCalledTimes(2)
    expect(cleanupVisibilityMock).toHaveBeenCalledTimes(2)
    expect(toolbox.repeatEvery).toHaveBeenCalledTimes(2)

    unmount(component)
  })

  it('respects the clockMode prop override without mutating settingsStore', () => {
    settingsStore.ui.clockMode = 'time'

    const component = mount(Clock, {
      target,
      props: { clockMode: 'analog' },
    })
    flushSync()

    expect(target.querySelector('svg#clock')).not.toBeNull()
    expect(settingsStore.ui.clockMode).toBe('time')

    target.querySelector<HTMLButtonElement>('button')?.click()
    flushSync()

    expect(target.querySelector('svg#clock')).toBeNull()
    expect(settingsStore.ui.clockMode).toBe('time')
    expect(settings.saveSettingsToStorage).not.toHaveBeenCalled()

    unmount(component)
  })
})
