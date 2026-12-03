import { flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as toolbox from '@melledijkstra/toolbox'
import {
  DEFAULT_SETTINGS,
  settings,
  settingsStore,
} from '@/settings/index.svelte'
import { standardTtlFixture } from '@/fixtures/timeToLive'
import type { TimeToLiveUnit } from '@/utils/timeToLive'
import Clock from './Clock.svelte'

describe('Clock', () => {
  let target: HTMLDivElement
  let cancelTickMock: ReturnType<typeof vi.fn<() => void>>
  let cleanupVisibilityMock: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)

    Object.assign(settingsStore.ui, DEFAULT_SETTINGS.ui)
    Object.assign(settingsStore.clock, DEFAULT_SETTINGS.clock)

    cancelTickMock = vi.fn()
    cleanupVisibilityMock = vi.fn()

    vi.spyOn(toolbox, 'getBrowserLocale').mockReturnValue('en-US')
    vi.spyOn(toolbox, 'getTime').mockReturnValue('12:34')
    vi.spyOn(toolbox, 'getTimePercentage').mockReturnValue('52%')
    vi.spyOn(toolbox, 'repeatEvery').mockImplementation(() => cancelTickMock)
    vi.spyOn(toolbox, 'onPageVisible').mockImplementation(
      () => cleanupVisibilityMock
    )
    vi.spyOn(settings, 'saveSettingsToStorage').mockResolvedValue()
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1)
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  })

  afterEach(() => {
    target.remove()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('cycles through time, percentage, analog, and ttl modes on click and saves to settings', () => {
    const component = mount(Clock, { target })
    flushSync()

    const button = target.querySelector<HTMLButtonElement>('button')
    expect(button?.textContent?.trim()).toBe('12:34')
    expect(target.querySelector('svg#clock')).toBeNull()

    // time -> percentage
    button?.click()
    flushSync()
    expect(settingsStore.clock.mode).toBe('percentage')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(1)
    expect(button?.textContent?.trim()).toBe('52%')

    // percentage -> analog
    button?.click()
    flushSync()
    expect(settingsStore.clock.mode).toBe('analog')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(2)
    const analogSvg = target.querySelector('svg#clock')
    expect(analogSvg).not.toBeNull()
    expect(analogSvg?.getAttribute('width')).toBe('220')
    expect(analogSvg?.getAttribute('height')).toBe('220')
    expect(analogSvg?.getAttribute('class')).toContain('drop-shadow-lg')
    expect(button?.className).not.toContain('before:blur-xl')

    // analog -> ttl
    button?.click()
    flushSync()
    expect(settingsStore.clock.mode).toBe('ttl')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(3)
    expect(target.querySelector('svg#clock')).toBeNull()
    expect(button?.textContent).toContain('Set birth date')

    // ttl -> time
    button?.click()
    flushSync()
    expect(settingsStore.clock.mode).toBe('time')
    expect(settings.saveSettingsToStorage).toHaveBeenCalledTimes(4)
    expect(button?.textContent?.trim()).toBe('12:34')

    unmount(component)
  })

  it('pauses the digital timer in analog mode and resumes when switching back', () => {
    settingsStore.clock.mode = 'analog'

    const component = mount(Clock, { target })
    flushSync()

    expect(toolbox.repeatEvery).not.toHaveBeenCalled()
    expect(toolbox.onPageVisible).not.toHaveBeenCalled()

    // Switch analog -> ttl (unconfigured, no timer) -> time
    const button = target.querySelector<HTMLButtonElement>('button')
    button?.click()
    flushSync()
    expect(toolbox.repeatEvery).not.toHaveBeenCalled()

    button?.click()
    flushSync()
    expect(toolbox.repeatEvery).toHaveBeenCalledTimes(1)
    expect(toolbox.onPageVisible).toHaveBeenCalledTimes(1)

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
    settingsStore.clock.mode = 'time'

    const component = mount(Clock, {
      target,
      props: { clockMode: 'analog' },
    })
    flushSync()

    expect(target.querySelector('svg#clock')).not.toBeNull()
    expect(settingsStore.clock.mode).toBe('time')

    target.querySelector<HTMLButtonElement>('button')?.click()
    flushSync()

    expect(target.querySelector('svg#clock')).toBeNull()
    expect(settingsStore.clock.mode).toBe('time')
    expect(settings.saveSettingsToStorage).not.toHaveBeenCalled()

    unmount(component)
  })

  it.each<{
    unit: TimeToLiveUnit
    expectedValue: string
    expectedLabel: string
    expectedInterval: number
  }>([
    {
      unit: 'seconds',
      expectedValue: '1,577,923,200',
      expectedLabel: 'seconds',
      expectedInterval: 1000,
    },
    {
      unit: 'hours',
      expectedValue: '438,312',
      expectedLabel: 'hours',
      expectedInterval: 60_000,
    },
    {
      unit: 'days',
      expectedValue: '18,263',
      expectedLabel: 'days',
      expectedInterval: 60_000,
    },
    {
      unit: 'weeks',
      expectedValue: '2,609',
      expectedLabel: 'weeks',
      expectedInterval: 60_000,
    },
  ])(
    'renders ttl mode for $unit and ticks every $expectedInterval ms',
    ({ unit, expectedValue, expectedLabel, expectedInterval }) => {
      vi.useFakeTimers()
      vi.setSystemTime(standardTtlFixture.now)

      settingsStore.clock.mode = 'ttl'
      settingsStore.clock.ttlBirthDate = standardTtlFixture.birthDate
      settingsStore.clock.ttlLifeExpectancyYears =
        standardTtlFixture.lifeExpectancyYears
      settingsStore.clock.ttlUnit = unit

      const component = mount(Clock, { target })
      flushSync()

      const button = target.querySelector<HTMLButtonElement>('button')
      expect(button?.textContent).toContain(expectedValue)
      expect(button?.textContent).toContain(expectedLabel)
      expect(toolbox.repeatEvery).toHaveBeenCalledWith(
        expect.any(Function),
        expectedInterval
      )
      expect(toolbox.onPageVisible).toHaveBeenCalledTimes(1)

      unmount(component)
      expect(cancelTickMock).toHaveBeenCalledTimes(1)
      expect(cleanupVisibilityMock).toHaveBeenCalledTimes(1)
    }
  )

  it('renders setup placeholder when ttl mode has no birth date configured', () => {
    settingsStore.clock.mode = 'ttl'
    settingsStore.clock.ttlBirthDate = ''

    const component = mount(Clock, { target })
    flushSync()

    const button = target.querySelector<HTMLButtonElement>('button')
    expect(button?.textContent).toContain('Set birth date')
    expect(toolbox.repeatEvery).not.toHaveBeenCalled()
    expect(toolbox.onPageVisible).not.toHaveBeenCalled()

    unmount(component)
  })
})
