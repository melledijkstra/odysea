import browser from 'webextension-polyfill'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  CLOCK_MODES,
  DEFAULT_SETTINGS,
  isClockMode,
  settings,
  settingsStore,
} from './index.svelte'
import { standardTtlFixture } from '@/fixtures/timeToLive'

describe('settings (Time-to-Live clock)', () => {
  beforeEach(() => {
    Object.assign(settingsStore.ui, DEFAULT_SETTINGS.ui)
    Object.assign(settingsStore.clock, DEFAULT_SETTINGS.clock)
    vi.mocked(browser.storage.sync.get).mockResolvedValue({})
    vi.mocked(browser.storage.sync.set).mockResolvedValue()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('includes ttl in CLOCK_MODES and defaults clock settings', () => {
    expect(CLOCK_MODES).toContain('ttl')
    expect(isClockMode('ttl')).toBe(true)
    expect(DEFAULT_SETTINGS.clock).toEqual({
      mode: 'time',
      ttlBirthDate: '',
      ttlLifeExpectancyYears: 80,
      ttlUnit: 'days',
    })
  })

  it('loads valid persisted clock settings from storage', async () => {
    vi.mocked(browser.storage.sync.get).mockResolvedValue({
      settings: {
        clock: {
          mode: 'ttl',
          ttlBirthDate: standardTtlFixture.birthDate,
          ttlLifeExpectancyYears: 90,
          ttlUnit: 'weeks',
        },
      },
    })

    const loaded = await settings.getSettingsFromStorage()

    expect(loaded.clock).toEqual({
      mode: 'ttl',
      ttlBirthDate: standardTtlFixture.birthDate,
      ttlLifeExpectancyYears: 90,
      ttlUnit: 'weeks',
    })
  })

  it('migrates legacy ui.clockMode from storage into clock.mode', async () => {
    vi.mocked(browser.storage.sync.get).mockResolvedValue({
      settings: {
        ui: {
          clockMode: 'analog',
        },
      },
    })

    const loaded = await settings.getSettingsFromStorage()

    expect(loaded.clock.mode).toBe('analog')
  })

  it('sanitizes invalid clock values from storage back to safe defaults', async () => {
    vi.mocked(browser.storage.sync.get).mockResolvedValue({
      settings: {
        clock: {
          mode: 'unknown-mode',
          ttlBirthDate: '2000-02-30',
          ttlLifeExpectancyYears: -10,
          ttlUnit: 'centuries',
        },
      },
    })

    const loaded = await settings.getSettingsFromStorage()

    expect(loaded.clock).toEqual({
      mode: 'time',
      ttlBirthDate: '',
      ttlLifeExpectancyYears: 80,
      ttlUnit: 'days',
    })
  })

  it('persists updated clock settings to storage', async () => {
    settingsStore.clock.mode = 'ttl'
    settingsStore.clock.ttlBirthDate = standardTtlFixture.birthDate
    settingsStore.clock.ttlLifeExpectancyYears = 85
    settingsStore.clock.ttlUnit = 'seconds'

    await settings.saveSettingsToStorage()

    expect(browser.storage.sync.set).toHaveBeenCalledWith({
      settings: expect.objectContaining({
        clock: {
          mode: 'ttl',
          ttlBirthDate: standardTtlFixture.birthDate,
          ttlLifeExpectancyYears: 85,
          ttlUnit: 'seconds',
        },
      }),
    })
  })
})
