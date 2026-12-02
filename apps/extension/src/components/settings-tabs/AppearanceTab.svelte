<script lang="ts">
  import {
    Input,
    Select,
    type SelectOption,
    TagInput,
    Toggle,
  } from '@melledijkstra/ui/svelte'
  import { settings, settingsStore } from '@/settings/index.svelte'

  const clockModeOptions: SelectOption[] = [
    { value: 'time', label: 'Digital' },
    { value: 'percentage', label: 'Day Percentage' },
    { value: 'analog', label: 'Analog' },
  ]
</script>

<h1 class="mb-2 text-xl">Appearance Settings</h1>
<Input
  label="Unsplash Query"
  name="unsplash-query"
  placeholder="Unsplash Query"
  type="text"
  bind:value={settingsStore.ui.dailyImageQuery}
  onchange={() => settings.saveSettingsToStorage()}
/>

<TagInput
  label="Unsplash Collections"
  name="unsplash-collections"
  placeholder="Collection ID (e.g., 12345)"
  class="mt-4"
  tags={settingsStore.ui.dailyImageCollections}
  ontagschange={(tags) => {
    settingsStore.ui.dailyImageCollections = tags
    settings.saveSettingsToStorage()
  }}
/>

<div class="mt-4 flex flex-col">
  <Select
    id="clock-mode"
    name="clock-mode"
    label="Clock Style"
    options={clockModeOptions}
    bind:value={settingsStore.ui.clockMode}
    onchange={() => settings.saveSettingsToStorage()}
  />
</div>

<Toggle
  label="Show quotes"
  name="show-quotes"
  parentClass="mt-5"
  onchange={settings.saveSettingsToStorage}
  bind:checked={settingsStore.ui.showQuotes}
/>
