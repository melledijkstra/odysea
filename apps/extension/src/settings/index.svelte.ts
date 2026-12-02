import browser, { type Storage } from 'webextension-polyfill'
import type { ModuleID } from '@/modules'
import { Logger } from '@/logger'
import type { ILogger } from '@/interfaces/logger.interface'

let changeListenersSet = false

export type BreathingSettings = {
  durationMinutes: number
  inhaleSeconds: number
  holdSeconds: number
  exhaleSeconds: number
  holdOutSeconds: number
  soundOn: boolean
}

export type ClockMode = 'time' | 'percentage' | 'analog'

export const CLOCK_MODES: readonly ClockMode[] = [
  'time',
  'percentage',
  'analog',
]

export function isClockMode(value: unknown): value is ClockMode {
  return typeof value === 'string' && CLOCK_MODES.includes(value as ClockMode)
}

export type SettingsState = {
  loaded?: boolean
  network: {
    serverlessHost: string
    databaseUri: string
  }
  modules: {
    [key in ModuleID]: boolean
  }
  ui: {
    showQuotes: boolean
    dailyImageQuery?: string
    dailyImageCollections?: string[]
    showCurrentTask: boolean
    clockMode: ClockMode
  }
  apiKeys: {
    weather?: string
    google_client_id?: string
    google_client_secret?: string
    google_health_client_id?: string
    google_health_client_secret?: string
    spotify?: string
    github_client_id?: string
    github_client_secret?: string
  }
  supabase: {
    url: string
    anonKey: string
  }
  breathing: BreathingSettings
}

const SETTINGS_KEY = 'settings' as const

const DEFAULT_MODULE_SETTINGS: { [key in ModuleID]: boolean } = {
  well_being: false,
  focus: false,
  weather: false,
  google_tasks: false,
  notes: false,
  spotify: false,
  habits: false,
}

function createDefaultSettings(): SettingsState {
  return {
    loaded: false,
    network: {
      serverlessHost: '',
      databaseUri: '',
    },
    supabase: {
      url: '',
      anonKey: '',
    },
    modules: { ...DEFAULT_MODULE_SETTINGS },
    ui: {
      showCurrentTask: false,
      dailyImageQuery: 'landscape',
      dailyImageCollections: [],
      showQuotes: true,
      clockMode: 'time',
    },
    apiKeys: {},
    breathing: {
      durationMinutes: 5,
      inhaleSeconds: 5,
      holdSeconds: 0,
      exhaleSeconds: 7,
      holdOutSeconds: 0,
      soundOn: true,
    },
  }
}

export const DEFAULT_SETTINGS: SettingsState = createDefaultSettings()

export const settingsStore = $state<SettingsState>(createDefaultSettings())

export class Settings implements ILogger {
  logger = new Logger('settings')
  // flag to indicate if the settings store is currently loading
  private loading = false
  // flag to indicate if the settings were changed locally
  // this is used to prevent triggering the storage change listener when settings
  // were changed by the same source as the listener
  private isLocalSettingsChange = false
  private storage: browser.Storage.StorageArea = browser.storage.sync

  public async initialize() {
    if (settingsStore.loaded || this.loading) {
      this.logger.log(
        'Settings store is already initialized or loading from storage'
      )
      return
    }

    this.logger.log('Initializing settings state')
    await this.syncSettingsStoreWithStorage()
  }

  public destroy() {
    this.removeSettingsChangeListener()
  }

  private mergeWithDefaults(
    storageSettings?: Partial<SettingsState>
  ): SettingsState {
    const legacyClockMode =
      !storageSettings?.ui?.clockMode && typeof localStorage !== 'undefined'
        ? localStorage.getItem('clockMode')
        : null

    return {
      ...DEFAULT_SETTINGS,
      ...storageSettings,
      ui: {
        ...DEFAULT_SETTINGS.ui,
        ...(isClockMode(legacyClockMode) ? { clockMode: legacyClockMode } : {}),
        ...storageSettings?.ui,
      },
      supabase: {
        ...DEFAULT_SETTINGS.supabase,
        ...storageSettings?.supabase,
      },
      breathing: {
        ...DEFAULT_SETTINGS.breathing,
        ...storageSettings?.breathing,
      },
      loaded: true,
    }
  }

  async syncSettingsStoreWithStorage() {
    if (this.loading) {
      this.logger.log('Settings store is already loading, skipping sync')
      return
    }

    this.loading = true

    const { settings: storageSettings } = (await this.storage.get(
      SETTINGS_KEY
    )) as { settings?: Partial<SettingsState> }

    this.logger.log('syncing settings store with storage...', {
      storageSettings,
    })

    const mergedSettings = this.mergeWithDefaults(storageSettings)

    Object.assign(settingsStore, mergedSettings)

    if (!changeListenersSet) {
      this.storage.onChanged?.addListener((changes) =>
        this.onStorageSettingsChanged(changes)
      )
      changeListenersSet = true
    }

    this.loading = false
  }

  async getSettingsFromStorage(): Promise<SettingsState> {
    const { settings: storageSettings } = (await this.storage.get(
      SETTINGS_KEY
    )) as { settings?: Partial<SettingsState> }

    return this.mergeWithDefaults(storageSettings)
  }

  saveSettingsToStorage = async () => {
    this.isLocalSettingsChange = true
    // make sure we don't save the loaded property to storage
    const settingsToStore = structuredClone($state.snapshot(settingsStore))
    delete settingsToStore.loaded
    this.logger.log('Saving settings to storage', {
      settingsToStore,
    })
    await this.storage.set({ settings: settingsToStore })
    this.isLocalSettingsChange = false
  }

  removeSettingsChangeListener() {
    this.storage.onChanged?.removeListener((changes) =>
      this.onStorageSettingsChanged(changes)
    )
  }

  onStorageSettingsChanged = (
    changes: Storage.StorageAreaOnChangedChangesType
  ) => {
    // ignore changes if they are from the same source as the listener
    if (!changes[SETTINGS_KEY] || this.isLocalSettingsChange) {
      return
    }

    const newSettings = changes[SETTINGS_KEY].newValue as Partial<SettingsState>
    this.logger.log(
      'onStorageSettingsChanged: settings changed, updating in memory',
      {
        newSettings,
      }
    )

    Object.assign(settingsStore, this.mergeWithDefaults(newSettings))
  }

  export(): SettingsState {
    const exportSettings = structuredClone($state.snapshot(settingsStore))
    // remove the loaded property from the exported settings
    delete exportSettings.loaded
    return exportSettings
  }
}

export const settings = new Settings()
