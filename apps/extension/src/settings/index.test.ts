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
    vi.mocked(browser.storage.sync.get).mockResolvedValue({})
    vi.mocked(browser.storage.sync.set).mockResolvedValue()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('includes ttl in CLOCK_MODES and defaults TTL UI settings', () => {
    expect(CLOCK_MODES).toContain('ttl')
    expect(isClockMode('ttl')).toBe(true)
    expect(DEFAULT_SETTINGS.ui.ttlBirthDate).toBe('')
    expect(DEFAULT_SETTINGS.ui.ttlLifeExpectancyYears).toBe(80)
    expect(DEFAULT_SETTINGS.ui.ttlUnit).toBe('days')
  })

  it('loads valid persisted TTL settings from storage', async () => {
    vi.mocked(browser.storage.sync.get).mockResolvedValue({
      settings: {
        ui: {
          clockMode: 'ttl',
          ttlBirthDate: standardTtlFixture.birthDate,
          ttlLifeExpectancyYears: 90,
          ttlUnit: 'weeks',
        },
      },
    })

    const loaded = await settings.getSettingsFromStorage()

    expect(loaded.ui.clockMode).toBe('ttl')
    expect(loaded.ui.ttlBirthDate).toBe(standardTtlFixture.birthDate)
    expect(loaded.ui.ttlLifeExpectancyYears).toBe(90)
    expect(loaded.ui.ttlUnit).toBe('weeks')
  })

  it('sanitizes invalid TTL values from storage back to safe defaults', async () => {
    vi.mocked(browser.storage.sync.get).mockResolvedValue({
      settings: {
        ui: {
          clockMode: 'unknown-mode',
          ttlBirthDate: '2000-02-30',
          ttlLifeExpectancyYears: -10,
          ttlUnit: 'centuries',
        },
      },
    })

    const loaded = await settings.getSettingsFromStorage()

    expect(loaded.ui.clockMode).toBe('time')
    expect(loaded.ui.ttlBirthDate).toBe('')
    expect(loaded.ui.ttlLifeExpectancyYears).toBe(80)
    expect(loaded.ui.ttlUnit).toBe('days')
  })

  it('persists updated TTL settings to storage', async () => {
    settingsStore.ui.clockMode = 'ttl'
    settingsStore.ui.ttlBirthDate = standardTtlFixture.birthDate
    settingsStore.ui.ttlLifeExpectancyYears = 85
    settingsStore.ui.ttlUnit = 'seconds'

    await settings.saveSettingsToStorage()

    expect(browser.storage.sync.set).toHaveBeenCalledWith({
      settings: expect.objectContaining({
        ui: expect.objectContaining({
          clockMode: 'ttl',
          ttlBirthDate: standardTtlFixture.birthDate,
          ttlLifeExpectancyYears: 85,
          ttlUnit: 'seconds',
        }),
      }),
    })
  })
})
