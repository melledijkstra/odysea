<script lang="ts">
  import type { FocusSession } from '@melledijkstra/api/schemas'
  import { Button } from '@melledijkstra/ui/svelte'
  import { focusRepository } from '@/db/focus'
  import { habitsRepository, type Habit } from '@/db/habits'
  import { notesRepository, type Note } from '@/db/notes'
  import type { IndexedDBRepository } from '@/db/repository'
  import type { OdyseaExtensionDB } from '@/db'
  import type { StoreNames, StoreValue } from 'idb'
  import {
    settings,
    settingsStore,
    type SettingsState,
  } from '@/settings/index.svelte'

  type Export = {
    databases?: {
      focusSessions?: FocusSession[]
      habits?: Habit[]
      notes?: Note[]
    }
    settings: SettingsState
  }

  async function restoreStore<K extends StoreNames<OdyseaExtensionDB>>(
    repository: IndexedDBRepository<K>,
    items?: StoreValue<OdyseaExtensionDB, K>[]
  ) {
    if (!items) return
    await repository.replaceAll(items)
  }

  async function exportData() {
    const [focusSessions, notes, habits] = await Promise.all([
      focusRepository.getAll(),
      notesRepository.getAll(),
      habitsRepository.getAll(),
    ])
    const exportData: Export = {
      databases: {
        focusSessions,
        habits,
        notes,
      },
      settings: settings.export(),
    }
    const data = JSON.stringify(exportData)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    try {
      const a = document.createElement('a')
      a.href = url
      a.download = 'export.json'
      a.click()
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  let fileInput: HTMLInputElement | undefined

  async function importData(event: Event) {
    const target = event.target as HTMLInputElement
    if (!target.files || target.files.length === 0) return

    const file = target.files[0]
    // Reset the input value to allow re-importing the same file
    target.value = ''
    const reader = new FileReader()

    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string
        const data: Export = JSON.parse(text)

        // Restore Settings
        if (data.settings) {
          Object.assign(
            settingsStore,
            settings.mergeWithDefaults(data.settings)
          )
          await settings.saveSettingsToStorage()
        }

        // Restore Databases
        if (data.databases) {
          await Promise.all([
            restoreStore(focusRepository, data.databases.focusSessions),
            restoreStore(notesRepository, data.databases.notes),
            restoreStore(habitsRepository, data.databases.habits),
          ])
        }

        alert('Data imported successfully!')
      } catch (err) {
        console.error('Error importing data:', err)
        alert('Failed to import data.')
      }
    }

    reader.readAsText(file)
  }
</script>

<h1 class="text-xl">Data Management</h1>
<p class="text-sm">Export or import your settings and data</p>
<div class="flex gap-2">
  <Button class="mt-2" onclick={exportData}>Export</Button>
  <Button class="mt-2" onclick={() => fileInput?.click()}>Import</Button>
  <input
    type="file"
    accept=".json"
    style="display: none;"
    bind:this={fileInput}
    onchange={importData}
  />
</div>
