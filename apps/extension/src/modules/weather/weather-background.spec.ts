import { describe, it, expect } from 'vitest'
import {
  resolveWeatherBackgroundVariant,
  TWILIGHT_WINDOW_SECONDS,
} from './weather-background'

describe('resolveWeatherBackgroundVariant', () => {
  it('maps OpenWeather icon codes to weather background variants', () => {
    expect(resolveWeatherBackgroundVariant({ iconId: '01d' })).toBe('clear-day')
    expect(resolveWeatherBackgroundVariant({ iconId: '01n' })).toBe(
      'clear-night'
    )

    for (const iconId of ['02d', '02n', '03d', '03n', '04d', '04n']) {
      expect(resolveWeatherBackgroundVariant({ iconId })).toBe('cloudy')
    }

    for (const iconId of ['09d', '09n', '10d', '10n']) {
      expect(resolveWeatherBackgroundVariant({ iconId })).toBe('rain')
    }

    for (const iconId of ['11d', '11n']) {
      expect(resolveWeatherBackgroundVariant({ iconId })).toBe('thunderstorm')
    }

    for (const iconId of ['13d', '13n']) {
      expect(resolveWeatherBackgroundVariant({ iconId })).toBe('snow')
    }

    for (const iconId of ['50d', '50n']) {
      expect(resolveWeatherBackgroundVariant({ iconId })).toBe('fog')
    }
  })

  it('falls back to default for unknown or missing icon codes', () => {
    expect(resolveWeatherBackgroundVariant({})).toBe('default')
    expect(resolveWeatherBackgroundVariant({ iconId: '' })).toBe('default')
    expect(resolveWeatherBackgroundVariant({ iconId: '99x' })).toBe('default')
  })

  it('detects sunrise when observed time is within the twilight window of sunrise on clear or partly cloudy skies', () => {
    const sunriseAt = 1_700_020_000
    const sunsetAt = sunriseAt + 12 * 3600

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '01d',
        observedAt: sunriseAt + 10 * 60,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('sunrise')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '01n',
        observedAt: sunriseAt - TWILIGHT_WINDOW_SECONDS,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('sunrise')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '02d',
        observedAt: sunriseAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('sunrise')
  })

  it('detects sunset when observed time is within the twilight window of sunset on clear or partly cloudy skies', () => {
    const sunriseAt = 1_700_020_000
    const sunsetAt = sunriseAt + 12 * 3600

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '01d',
        observedAt: sunsetAt - 15 * 60,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('sunset')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '03n',
        observedAt: sunsetAt + TWILIGHT_WINDOW_SECONDS,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('sunset')
  })

  it('does not trigger sunrise or sunset outside the twilight window', () => {
    const sunriseAt = 1_700_020_000
    const sunsetAt = sunriseAt + 12 * 3600

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '01d',
        observedAt: sunriseAt + TWILIGHT_WINDOW_SECONDS + 1,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('clear-day')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '01n',
        observedAt: sunsetAt + TWILIGHT_WINDOW_SECONDS + 1,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('clear-night')
  })

  it('keeps precipitation, fog, storm, and overcast variants even near sunrise or sunset', () => {
    const sunriseAt = 1_700_020_000
    const sunsetAt = sunriseAt + 12 * 3600

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '09d',
        observedAt: sunriseAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('rain')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '11d',
        observedAt: sunsetAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('thunderstorm')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '13d',
        observedAt: sunriseAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('snow')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '50d',
        observedAt: sunriseAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('fog')

    expect(
      resolveWeatherBackgroundVariant({
        iconId: '04d',
        observedAt: sunsetAt,
        sunriseAt,
        sunsetAt,
      })
    ).toBe('cloudy')
  })
})
