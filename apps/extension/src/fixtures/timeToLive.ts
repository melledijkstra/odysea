import type { TimeToLiveUnit } from '@/utils/timeToLive'

export interface TimeToLiveFixture {
  birthDate: string
  lifeExpectancyYears: number
  now: Date
}

export const standardTtlFixture: TimeToLiveFixture = {
  // Dummy birth date: 1990-01-01 + 80 years = 2070-01-01T00:00:00Z
  // Reference "now": 2020-01-01T00:00:00Z -> 50 years (18,263 days including 13 leap years)
  birthDate: '1990-01-01',
  lifeExpectancyYears: 80,
  now: new Date('2020-01-01T00:00:00.000Z'),
}

export const oneDayRemainingFixture: TimeToLiveFixture = {
  birthDate: '1995-06-15',
  lifeExpectancyYears: 80,
  now: new Date('2075-06-14T00:00:00.000Z'),
}

export const oneSecondRemainingFixture: TimeToLiveFixture = {
  birthDate: '1995-06-15',
  lifeExpectancyYears: 80,
  now: new Date('2075-06-14T23:59:59.000Z'),
}

export const expiredTtlFixture: TimeToLiveFixture = {
  birthDate: '1940-01-01',
  lifeExpectancyYears: 80,
  now: new Date('2025-01-01T00:00:00.000Z'),
}

export const leapDayBirthFixture: TimeToLiveFixture = {
  birthDate: '2000-02-29',
  lifeExpectancyYears: 80,
  now: new Date('2080-02-28T00:00:00.000Z'),
}

export const leapDayNonLeapTargetFixture: TimeToLiveFixture = {
  birthDate: '2000-02-29',
  lifeExpectancyYears: 81,
  now: new Date('2081-02-28T00:00:00.000Z'),
}

export const allTtlUnits: readonly TimeToLiveUnit[] = [
  'seconds',
  'hours',
  'days',
  'weeks',
]
