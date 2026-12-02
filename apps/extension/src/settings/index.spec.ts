import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import browser from 'webextension-polyfill'
import { DEFAULT_SETTINGS, Settings, settingsStore } from './index.svelte'

describe('Settings clockMode defaults and migration', () => {
  beforeEach(() => {
    Object.assign(settingsStore, structuredClone(DEFAULT_SETTINGS))
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('defaults ui.clockMode to time when storage contains partial ui settings', async () => {
    vi.spyOn(browser.storage.sync, 'get').mockResolvedValue({
      settings: {
        ui: {
          showQuotes: false,
          showCurrentTask: true,
        },
      },
    })

    const instance = new Settings()
    const result = await instance.getSettingsFromStorage()

    expect(result.ui.clockMode).toBe('time')
    expect(result.ui.showQuotes).toBe(false)
    expect(result.ui.showCurrentTask).toBe(true)
  })

  it('migrates legacy localStorage clockMode when ui.clockMode is not stored', async () => {
    localStorage.setItem('clockMode', 'percentage')
    vi.spyOn(browser.storage.sync, 'get').mockResolvedValue({
      settings: {
        ui: {
          showQuotes: true,
          showCurrentTask: false,
        },
      },
    })

    const instance = new Settings()
    const result = await instance.getSettingsFromStorage()

    expect(result.ui.clockMode).toBe('percentage')
  })

  it('prefers stored ui.clockMode over legacy localStorage value', async () => {
    localStorage.setItem('clockMode', 'percentage')
    vi.spyOn(browser.storage.sync, 'get').mockResolvedValue({
      settings: {
        ui: {
          showQuotes: true,
          showCurrentTask: false,
          clockMode: 'analog',
        },
      },
    })

    const instance = new Settings()
    const result = await instance.getSettingsFromStorage()

    expect(result.ui.clockMode).toBe('analog')
  })
})
