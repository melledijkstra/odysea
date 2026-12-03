import { describe, it, expect, vi, afterEach } from 'vitest'
import * as toolbox from '@melledijkstra/toolbox'
import {
  DEFAULT_TTL_LIFE_EXPECTANCY_YEARS,
  MAX_TTL_LIFE_EXPECTANCY_YEARS,
  calculateTargetDate,
  calculateTimeToLive,
  formatTimeToLive,
  isTimeToLiveUnit,
  parseBirthDate,
  sanitizeLifeExpectancyYears,
} from './timeToLive'
import {
  expiredTtlFixture,
  leapDayBirthFixture,
  leapDayNonLeapTargetFixture,
  oneDayRemainingFixture,
  oneSecondRemainingFixture,
  standardTtlFixture,
} from '@/fixtures/timeToLive'

describe('timeToLive', () => {
  describe('isTimeToLiveUnit', () => {
    it('accepts valid TTL units', () => {
      expect(isTimeToLiveUnit('seconds')).toBe(true)
      expect(isTimeToLiveUnit('hours')).toBe(true)
      expect(isTimeToLiveUnit('days')).toBe(true)
      expect(isTimeToLiveUnit('weeks')).toBe(true)
    })

    it('rejects invalid values', () => {
      expect(isTimeToLiveUnit('months')).toBe(false)
      expect(isTimeToLiveUnit('years')).toBe(false)
      expect(isTimeToLiveUnit('')).toBe(false)
      expect(isTimeToLiveUnit(42)).toBe(false)
      expect(isTimeToLiveUnit(null)).toBe(false)
      expect(isTimeToLiveUnit(undefined)).toBe(false)
    })
  })

  describe('sanitizeLifeExpectancyYears', () => {
    it('returns rounded valid values within bounds', () => {
      expect(sanitizeLifeExpectancyYears(80)).toBe(80)
      expect(sanitizeLifeExpectancyYears(85.6)).toBe(86)
      expect(sanitizeLifeExpectancyYears(1)).toBe(1)
    })

    it('clamps values above maximum', () => {
      expect(sanitizeLifeExpectancyYears(250)).toBe(
        MAX_TTL_LIFE_EXPECTANCY_YEARS
      )
    })

    it('falls back to default for non-positive or invalid values', () => {
      expect(sanitizeLifeExpectancyYears(0)).toBe(
        DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
      )
      expect(sanitizeLifeExpectancyYears(-10)).toBe(
        DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
      )
      expect(sanitizeLifeExpectancyYears(Number.NaN)).toBe(
        DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
      )
      expect(sanitizeLifeExpectancyYears('80')).toBe(
        DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
      )
      expect(sanitizeLifeExpectancyYears(undefined)).toBe(
        DEFAULT_TTL_LIFE_EXPECTANCY_YEARS
      )
    })
  })

  describe('parseBirthDate', () => {
    it('parses valid YYYY-MM-DD dates', () => {
      expect(parseBirthDate('1990-01-01')).toEqual({
        year: 1990,
        month: 1,
        day: 1,
      })
      expect(parseBirthDate('2000-02-29')).toEqual({
        year: 2000,
        month: 2,
        day: 29,
      })
    })

    it('returns null for empty, malformed, or impossible dates', () => {
      expect(parseBirthDate('')).toBeNull()
      expect(parseBirthDate('1990/01/01')).toBeNull()
      expect(parseBirthDate('1990-13-01')).toBeNull()
      expect(parseBirthDate('2001-02-29')).toBeNull()
      expect(parseBirthDate('2000-02-30')).toBeNull()
      expect(parseBirthDate('not-a-date')).toBeNull()
    })
  })

  describe('calculateTargetDate', () => {
    it('adds life expectancy years to birth date in UTC', () => {
      const target = calculateTargetDate('1990-01-01', 80)
      expect(target?.toISOString()).toBe('2070-01-01T00:00:00.000Z')
    })

    it('handles leap day births on leap and non-leap target years', () => {
      expect(calculateTargetDate('2000-02-29', 80)?.toISOString()).toBe(
        '2080-02-29T00:00:00.000Z'
      )
      expect(calculateTargetDate('2000-02-29', 81)?.toISOString()).toBe(
        '2081-03-01T00:00:00.000Z'
      )
    })

    it('returns null for invalid birth date or life expectancy', () => {
      expect(calculateTargetDate('', 80)).toBeNull()
      expect(calculateTargetDate('2000-02-30', 80)).toBeNull()
      expect(calculateTargetDate('1990-01-01', 0)).toBeNull()
      expect(calculateTargetDate('1990-01-01', -5)).toBeNull()
      expect(calculateTargetDate('1990-01-01', Number.NaN)).toBeNull()
    })
  })

  describe('calculateTimeToLive', () => {
    it('calculates remaining time across all four units', () => {
      // 18,263 days = 2,609 weeks (floor(18263 / 7) = 2609)
      // 18,263 * 24 = 438,312 hours
      // 18,263 * 86,400 = 1,577,923,200 seconds
      const days = calculateTimeToLive({
        ...standardTtlFixture,
        unit: 'days',
        locale: 'en-US',
      })
      expect(days).toEqual({
        value: 18263,
        unit: 'days',
        formattedValue: '18,263',
        unitLabel: 'days',
        formatted: '18,263 days',
        isExpired: false,
      })

      const weeks = calculateTimeToLive({
        ...standardTtlFixture,
        unit: 'weeks',
        locale: 'en-US',
      })
      expect(weeks).toEqual({
        value: 2609,
        unit: 'weeks',
        formattedValue: '2,609',
        unitLabel: 'weeks',
        formatted: '2,609 weeks',
        isExpired: false,
      })

      const hours = calculateTimeToLive({
        ...standardTtlFixture,
        unit: 'hours',
        locale: 'en-US',
      })
      expect(hours).toEqual({
        value: 438312,
        unit: 'hours',
        formattedValue: '438,312',
        unitLabel: 'hours',
        formatted: '438,312 hours',
        isExpired: false,
      })

      const seconds = calculateTimeToLive({
        ...standardTtlFixture,
        unit: 'seconds',
        locale: 'en-US',
      })
      expect(seconds).toEqual({
        value: 1577923200,
        unit: 'seconds',
        formattedValue: '1,577,923,200',
        unitLabel: 'seconds',
        formatted: '1,577,923,200 seconds',
        isExpired: false,
      })
    })

    it('uses singular labels when remaining value is 1', () => {
      expect(
        calculateTimeToLive({
          ...oneDayRemainingFixture,
          unit: 'days',
        })
      ).toMatchObject({
        value: 1,
        formattedValue: '1',
        unitLabel: 'day',
        formatted: '1 day',
      })

      expect(
        calculateTimeToLive({
          ...oneSecondRemainingFixture,
          unit: 'seconds',
        })
      ).toMatchObject({
        value: 1,
        formattedValue: '1',
        unitLabel: 'second',
        formatted: '1 second',
      })
    })

    it('handles leap day boundaries accurately', () => {
      expect(
        calculateTimeToLive({
          ...leapDayBirthFixture,
          unit: 'days',
        })
      ).toMatchObject({
        value: 1,
        formatted: '1 day',
        isExpired: false,
      })

      expect(
        calculateTimeToLive({
          ...leapDayNonLeapTargetFixture,
          unit: 'days',
        })
      ).toMatchObject({
        value: 1,
        formatted: '1 day',
        isExpired: false,
      })
    })

    it('clamps remaining time to 0 when past target date', () => {
      const result = calculateTimeToLive({
        ...expiredTtlFixture,
        unit: 'days',
      })

      expect(result).toEqual({
        value: 0,
        unit: 'days',
        formattedValue: '0',
        unitLabel: 'days',
        formatted: '0 days',
        isExpired: true,
      })
    })

    it('returns null when birth date is missing or invalid', () => {
      expect(
        calculateTimeToLive({
          birthDate: '',
          lifeExpectancyYears: 80,
          unit: 'days',
          now: standardTtlFixture.now,
        })
      ).toBeNull()

      expect(
        calculateTimeToLive({
          birthDate: 'invalid',
          lifeExpectancyYears: 80,
          unit: 'days',
          now: standardTtlFixture.now,
        })
      ).toBeNull()
    })
  })

  describe('formatTimeToLive', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('formats numbers with grouping separators and singular/plural units', () => {
      expect(formatTimeToLive(1, 'hours')).toEqual({
        formattedValue: '1',
        unitLabel: 'hour',
        formatted: '1 hour',
      })
      expect(formatTimeToLive(1, 'weeks')).toEqual({
        formattedValue: '1',
        unitLabel: 'week',
        formatted: '1 week',
      })
      expect(formatTimeToLive(0, 'seconds')).toEqual({
        formattedValue: '0',
        unitLabel: 'seconds',
        formatted: '0 seconds',
      })
    })

    it('respects explicit and browser locales instead of hardcoding en-US', () => {
      expect(formatTimeToLive(18263, 'days', 'nl-NL')).toEqual({
        formattedValue: '18.263',
        unitLabel: 'days',
        formatted: '18.263 days',
      })

      vi.spyOn(toolbox, 'getBrowserLocale').mockReturnValue('de-DE')
      expect(formatTimeToLive(18263, 'days')).toEqual({
        formattedValue: '18.263',
        unitLabel: 'days',
        formatted: '18.263 days',
      })
    })
  })
})
