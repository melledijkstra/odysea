<script lang="ts">
  import {
    Input,
    Select,
    type SelectOption,
    TagInput,
    Toggle,
  } from '@melledijkstra/ui/svelte'
  import { settings, settingsStore } from '@/settings/index.svelte'
  import {
    MAX_TTL_LIFE_EXPECTANCY_YEARS,
    MIN_TTL_LIFE_EXPECTANCY_YEARS,
    sanitizeLifeExpectancyYears,
  } from '@/utils/timeToLive'

  const clockModeOptions: SelectOption[] = [
    { value: 'time', label: 'Digital' },
    { value: 'percentage', label: 'Day Percentage' },
    { value: 'analog', label: 'Analog' },
    { value: 'ttl', label: 'Time to Live' },
  ]

  const ttlUnitOptions: SelectOption[] = [
    { value: 'seconds', label: 'Seconds' },
    { value: 'hours', label: 'Hours' },
    { value: 'days', label: 'Days' },
    { value: 'weeks', label: 'Weeks' },
  ]

  function handleLifeExpectancyChange() {
    settingsStore.clock.ttlLifeExpectancyYears = sanitizeLifeExpectancyYears(
      Number(settingsStore.clock.ttlLifeExpectancyYears)
    )
    settings.saveSettingsToStorage()
  }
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
    bind:value={settingsStore.clock.mode}
    onchange={() => settings.saveSettingsToStorage()}
  />
</div>

{#if settingsStore.clock.mode === 'ttl'}
  <div
    class="mt-4 flex flex-col gap-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700"
  >
    <Input
      id="ttl-birth-date"
      name="ttl-birth-date"
      label="Birth Date"
      type="date"
      bind:value={settingsStore.clock.ttlBirthDate}
      onchange={() => settings.saveSettingsToStorage()}
    />

    <Input
      id="ttl-life-expectancy"
      name="ttl-life-expectancy"
      label="Life Expectancy (years)"
      type="number"
      min={MIN_TTL_LIFE_EXPECTANCY_YEARS}
      max={MAX_TTL_LIFE_EXPECTANCY_YEARS}
      bind:value={settingsStore.clock.ttlLifeExpectancyYears}
      onchange={handleLifeExpectancyChange}
    />

    <div class="flex flex-col">
      <Select
        id="ttl-unit"
        name="ttl-unit"
        label="Time to Live Unit"
        options={ttlUnitOptions}
        bind:value={settingsStore.clock.ttlUnit}
        onchange={() => settings.saveSettingsToStorage()}
      />
    </div>
  </div>
{/if}

<Toggle
  label="Show quotes"
  name="show-quotes"
  parentClass="mt-5"
  onchange={settings.saveSettingsToStorage}
  bind:checked={settingsStore.ui.showQuotes}
/>
