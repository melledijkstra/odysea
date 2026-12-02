export type WeatherDetails = {
  iconId: string
  temperatureC: number
  feelsLikeC: number
  description: string
  highC?: number
  lowC?: number
  windKmh: number
  windGustKmh?: number
  windCompass: string
  windDeg: number
  humidity: number
  uvi: number
  uviLevel: string
  sunriseTime?: string
  sunsetTime?: string
  observedAt?: number
  sunriseAt?: number
  sunsetAt?: number
  visibilityKm: number
  pressureHpa: number
}

export type WeatherBackgroundVariant =
  | 'clear-day'
  | 'clear-night'
  | 'sunrise'
  | 'sunset'
  | 'cloudy'
  | 'rain'
  | 'thunderstorm'
  | 'snow'
  | 'fog'
  | 'default'

export type HourlyWeather = {
  id: number
  label: string
  iconId: string
  temperatureC: number
  precipChance: number
}

export type DailyWeather = {
  id: number
  label: string
  iconId: string
  description: string
  lowC: number
  highC: number
  precipChance: number
}

export type WeatherTab = 'today' | 'forecast'
