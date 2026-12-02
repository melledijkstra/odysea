import type { WeatherBackgroundVariant } from './types'

export const TWILIGHT_WINDOW_SECONDS = 35 * 60

const TWILIGHT_ELIGIBLE_ICONS = new Set([
  '01d',
  '01n',
  '02d',
  '02n',
  '03d',
  '03n',
])

export type WeatherBackgroundInput = {
  iconId?: string
  observedAt?: number
  sunriseAt?: number
  sunsetAt?: number
}

export function resolveWeatherBackgroundVariant({
  iconId,
  observedAt,
  sunriseAt,
  sunsetAt,
}: WeatherBackgroundInput): WeatherBackgroundVariant {
  if (
    iconId &&
    observedAt !== undefined &&
    TWILIGHT_ELIGIBLE_ICONS.has(iconId)
  ) {
    const sunriseDiff =
      sunriseAt !== undefined ? Math.abs(observedAt - sunriseAt) : Infinity
    const sunsetDiff =
      sunsetAt !== undefined ? Math.abs(observedAt - sunsetAt) : Infinity

    if (
      sunriseDiff <= TWILIGHT_WINDOW_SECONDS ||
      sunsetDiff <= TWILIGHT_WINDOW_SECONDS
    ) {
      return sunriseDiff <= sunsetDiff ? 'sunrise' : 'sunset'
    }
  }

  switch (iconId) {
    case '01d':
      return 'clear-day'
    case '01n':
      return 'clear-night'
    case '02d':
    case '02n':
    case '03d':
    case '03n':
    case '04d':
    case '04n':
      return 'cloudy'
    case '09d':
    case '09n':
    case '10d':
    case '10n':
      return 'rain'
    case '11d':
    case '11n':
      return 'thunderstorm'
    case '13d':
    case '13n':
      return 'snow'
    case '50d':
    case '50n':
      return 'fog'
    default:
      return 'default'
  }
}
