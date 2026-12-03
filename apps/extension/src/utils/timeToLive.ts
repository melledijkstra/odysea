import {
  days,
  getBrowserLocale,
  hours,
  seconds,
  weeks,
} from '@melledijkstra/toolbox'

export const TTL_UNITS = ['seconds', 'hours', 'days', 'weeks'] as const

export type TimeToLiveUnit = (typeof TTL_UNITS)[number]

export const DEFAULT_TTL_LIFE_EXPECTANCY_YEARS = 80
export const MIN_TTL_LIFE_EXPECTANCY_YEARS = 1
export const MAX_TTL_LIFE_EXPECTANCY_YEARS = 150

export interface BirthDateParts {
  year: number
  month: number
  day: number
}

export interface FormattedTimeToLive {
  formattedValue: string
  unitLabel: string
  formatted: string
}

export interface TimeToLiveResult extends FormattedTimeToLive {
  value: number
  unit: TimeToLiveUnit
  isExpired: boolean
}

export interface CalculateTimeToLiveOptions {
  birthDate: string
  lifeExpectancyYears: number
  unit: TimeToLiveUnit
  now?: Date
  locale?: string
}

const BIRTH_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const UNIT_MS: Record<TimeToLiveUnit, number> = {
  seconds: seconds(1),
  hours: hours(1),
  days: days(1),
  weeks: weeks(1),
}

const UNIT_LABELS: Record<
  TimeToLiveUnit,
  { singular: string; plural: string }
> = {
  seconds: { singular: 'second', plural: 'seconds' },
  hours: { singular: 'hour', plural: 'hours' },
  days: { singular: 'day', plural: 'days' },
  weeks: { singular: 'week', plural: 'weeks' },
}

export function isTimeToLiveUnit(value: unknown): value is TimeToLiveUnit {
  return (
    typeof value === 'string' && TTL_UNITS.includes(value as TimeToLiveUnit)
  )
}

export function sanitizeLifeExpectancyYears(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < MIN_TTL_LIFE_EXPECTANCY_YEARS
  ) {
    return DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
  }

  return Math.min(MAX_TTL_LIFE_EXPECTANCY_YEARS, Math.round(value))
}

export function parseBirthDate(birthDate: string): BirthDateParts | null {
  const match = BIRTH_DATE_PATTERN.exec(birthDate)
  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  const utcDate = new Date(Date.UTC(year, month - 1, day))
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null
  }

  return { year, month, day }
}

export function calculateTargetDate(
  birthDate: string,
  lifeExpectancyYears: number
): Date | null {
  const parts = parseBirthDate(birthDate)
  if (
    !parts ||
    !Number.isFinite(lifeExpectancyYears) ||
    lifeExpectancyYears < MIN_TTL_LIFE_EXPECTANCY_YEARS
  ) {
    return null
  }

  return new Date(
    Date.UTC(
      parts.year + Math.round(lifeExpectancyYears),
      parts.month - 1,
      parts.day
    )
  )
}

export function formatTimeToLive(
  value: number,
  unit: TimeToLiveUnit,
  locale?: string
): FormattedTimeToLive {
  const safeValue = Math.max(0, Math.floor(value))
  const resolvedLocale = locale ?? getBrowserLocale()
  const formattedValue = new Intl.NumberFormat(resolvedLocale).format(safeValue)
  const labels = UNIT_LABELS[unit]
  const unitLabel = safeValue === 1 ? labels.singular : labels.plural

  return {
    formattedValue,
    unitLabel,
    formatted: `${formattedValue} ${unitLabel}`,
  }
}

export function calculateTimeToLive({
  birthDate,
  lifeExpectancyYears,
  unit,
  now = new Date(),
  locale,
}: CalculateTimeToLiveOptions): TimeToLiveResult | null {
  const targetDate = calculateTargetDate(birthDate, lifeExpectancyYears)
  if (!targetDate) {
    return null
  }

  const remainingMs = targetDate.getTime() - now.getTime()
  const isExpired = remainingMs <= 0
  const clampedMs = Math.max(0, remainingMs)
  const value = Math.floor(clampedMs / UNIT_MS[unit])
  const formatted = formatTimeToLive(value, unit, locale)

  return {
    value,
    unit,
    isExpired,
    ...formatted,
  }
}
