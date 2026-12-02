<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import { Popover } from 'bits-ui'
  import WeatherPanel from '@/modules/weather/WeatherPanel.svelte'
  import {
    SAMPLE_CLEAR_DAY_WEATHER_DETAILS,
    SAMPLE_CLEAR_NIGHT_WEATHER_DETAILS,
    SAMPLE_CLOUDY_WEATHER_DETAILS,
    SAMPLE_DAILY_WEATHER,
    SAMPLE_FOG_WEATHER_DETAILS,
    SAMPLE_HOURLY_WEATHER,
    SAMPLE_RAINY_WEATHER_DETAILS,
    SAMPLE_SNOW_WEATHER_DETAILS,
    SAMPLE_SUNRISE_WEATHER_DETAILS,
    SAMPLE_SUNSET_WEATHER_DETAILS,
    SAMPLE_THUNDERSTORM_WEATHER_DETAILS,
    SAMPLE_WEATHER_DETAILS,
  } from '@/fixtures/weather'

  const { Story } = defineMeta({
    title: 'Modules/WeatherPanel',
    component: WeatherPanel,
    args: {
      location: 'Amsterdam',
      current: SAMPLE_WEATHER_DETAILS,
      hourly: SAMPLE_HOURLY_WEATHER,
      daily: SAMPLE_DAILY_WEATHER,
      updatedLabel: 'Updated 3m ago',
      defaultTab: 'today',
    },
  })
</script>

{#snippet template(args: Parameters<typeof WeatherPanel>[1])}
  <div class="flex justify-end p-8">
    <Popover.Root open={true}>
      <Popover.Trigger class="text-xs px-2 py-1 rounded bg-white/10">
        {args.current.temperatureC}°C {args.location}
      </Popover.Trigger>
      <WeatherPanel {...args} />
    </Popover.Root>
  </div>
{/snippet}

<Story name="Today" {template} />

<Story
  name="Forecast"
  args={{
    defaultTab: 'forecast',
  }}
  {template}
/>

<Story
  name="Loading Forecasts"
  args={{
    hourly: [],
    daily: [],
    isHourlyLoading: true,
    isDailyLoading: true,
  }}
  {template}
/>

<Story
  name="Clear Day"
  args={{
    location: 'Lisbon',
    current: SAMPLE_CLEAR_DAY_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Clear Night"
  args={{
    location: 'Tokyo',
    current: SAMPLE_CLEAR_NIGHT_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Sunrise"
  args={{
    location: 'Barcelona',
    current: SAMPLE_SUNRISE_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Sunset"
  args={{
    location: 'San Francisco',
    current: SAMPLE_SUNSET_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Cloudy Conditions"
  args={{
    location: 'Dublin',
    current: SAMPLE_CLOUDY_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Rainy Conditions"
  args={{
    location: 'London',
    current: SAMPLE_RAINY_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Thunderstorm"
  args={{
    location: 'Miami',
    current: SAMPLE_THUNDERSTORM_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Snow"
  args={{
    location: 'Oslo',
    current: SAMPLE_SNOW_WEATHER_DETAILS,
  }}
  {template}
/>

<Story
  name="Fog"
  args={{
    location: 'Edinburgh',
    current: SAMPLE_FOG_WEATHER_DETAILS,
  }}
  {template}
/>
