import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  SAMPLE_CLEAR_DAY_WEATHER_DETAILS,
  SAMPLE_CLEAR_NIGHT_WEATHER_DETAILS,
  SAMPLE_CLOUDY_WEATHER_DETAILS,
  SAMPLE_FOG_WEATHER_DETAILS,
  SAMPLE_RAINY_WEATHER_DETAILS,
  SAMPLE_SNOW_WEATHER_DETAILS,
  SAMPLE_SUNRISE_WEATHER_DETAILS,
  SAMPLE_SUNSET_WEATHER_DETAILS,
  SAMPLE_THUNDERSTORM_WEATHER_DETAILS,
} from '@/fixtures/weather'
import type { WeatherBackgroundVariant, WeatherDetails } from './types'
import WeatherBackground from './WeatherBackground.svelte'

describe('WeatherBackground', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  const cases: Array<[string, WeatherDetails, WeatherBackgroundVariant]> = [
    ['clear day', SAMPLE_CLEAR_DAY_WEATHER_DETAILS, 'clear-day'],
    ['clear night', SAMPLE_CLEAR_NIGHT_WEATHER_DETAILS, 'clear-night'],
    ['sunrise', SAMPLE_SUNRISE_WEATHER_DETAILS, 'sunrise'],
    ['sunset', SAMPLE_SUNSET_WEATHER_DETAILS, 'sunset'],
    ['cloudy', SAMPLE_CLOUDY_WEATHER_DETAILS, 'cloudy'],
    ['rain', SAMPLE_RAINY_WEATHER_DETAILS, 'rain'],
    ['thunderstorm', SAMPLE_THUNDERSTORM_WEATHER_DETAILS, 'thunderstorm'],
    ['snow', SAMPLE_SNOW_WEATHER_DETAILS, 'snow'],
    ['fog', SAMPLE_FOG_WEATHER_DETAILS, 'fog'],
  ]

  it.each(cases)(
    'renders subtle decorative non-interactive layer for %s conditions',
    (_label, weather, expectedVariant) => {
      const component = mount(WeatherBackground, {
        target,
        props: {
          iconId: weather.iconId,
          observedAt: weather.observedAt,
          sunriseAt: weather.sunriseAt,
          sunsetAt: weather.sunsetAt,
        },
      })
      flushSync()

      const wrapper = target.querySelector<HTMLDivElement>(
        '[data-weather-background]'
      )
      expect(wrapper).not.toBeNull()
      expect(wrapper?.getAttribute('data-weather-background')).toBe(
        expectedVariant
      )
      expect(wrapper?.getAttribute('aria-hidden')).toBe('true')
      expect(wrapper?.className).toContain('pointer-events-none')
      expect(wrapper?.querySelector('svg')).not.toBeNull()

      unmount(component)
    }
  )

  it('renders the default fallback variant for unknown icon codes', () => {
    const component = mount(WeatherBackground, {
      target,
      props: { iconId: 'unknown' },
    })
    flushSync()

    const wrapper = target.querySelector<HTMLDivElement>(
      '[data-weather-background]'
    )
    expect(wrapper?.getAttribute('data-weather-background')).toBe('default')
    expect(wrapper?.getAttribute('aria-hidden')).toBe('true')
    expect(wrapper?.className).toContain('pointer-events-none')

    unmount(component)
  })
})
