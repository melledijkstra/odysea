import { describe, expect, it } from 'vitest'
import { IdParamSchema } from './common'
import {
  CreateFocusSessionInputSchema,
  FocusSessionSchema,
  UpdateFocusSessionInputSchema,
} from './focus-sessions'
import {
  FULL_CREATE_FOCUS_SESSION_INPUT,
  INVALID_CREATE_FOCUS_SESSION_INPUTS,
  INVALID_ID_PARAMS,
  MINIMAL_CREATE_FOCUS_SESSION_INPUT,
  OFFSET_DATETIME_CREATE_INPUT,
  SAMPLE_FOCUS_SESSION,
  UPDATED_FOCUS_SESSION_INPUT,
  WHITESPACE_FIELDS_CREATE_INPUT,
} from '../fixtures/focus-sessions'

describe('IdParamSchema', () => {
  it('parses a valid positive integer string into a number', () => {
    const result = IdParamSchema.safeParse({ id: '42' })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({ id: 42 })
    }
  })

  it.each(INVALID_ID_PARAMS)('rejects $label', ({ value }) => {
    const result = IdParamSchema.safeParse(value)
    expect(result.success).toBe(false)
  })
})

describe('CreateFocusSessionInputSchema', () => {
  it('accepts a minimal valid payload', () => {
    const parsed = CreateFocusSessionInputSchema.parse(
      MINIMAL_CREATE_FOCUS_SESSION_INPUT
    )
    expect(parsed).toEqual(MINIMAL_CREATE_FOCUS_SESSION_INPUT)
  })

  it('accepts a full valid payload', () => {
    const parsed = CreateFocusSessionInputSchema.parse(
      FULL_CREATE_FOCUS_SESSION_INPUT
    )
    expect(parsed).toEqual(FULL_CREATE_FOCUS_SESSION_INPUT)
  })

  it('accepts ISO-8601 datetimes with timezone offsets', () => {
    const parsed = CreateFocusSessionInputSchema.parse(
      OFFSET_DATETIME_CREATE_INPUT
    )
    expect(parsed).toEqual(OFFSET_DATETIME_CREATE_INPUT)
  })

  it('accepts equal startDateTime and endDateTime', () => {
    const parsed = CreateFocusSessionInputSchema.parse({
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      endDateTime: MINIMAL_CREATE_FOCUS_SESSION_INPUT.startDateTime,
    })
    expect(parsed.endDateTime).toBe(parsed.startDateTime)
  })

  it('trims topic, taskId, and tags', () => {
    const parsed = CreateFocusSessionInputSchema.parse(
      WHITESPACE_FIELDS_CREATE_INPUT
    )
    expect(parsed.topic).toBe('Trimmed topic')
    expect(parsed.taskId).toBe('task-202')
    expect(parsed.tags).toEqual(['alpha', 'beta'])
  })

  it('strips unknown fields such as id', () => {
    const parsed = CreateFocusSessionInputSchema.parse({
      ...MINIMAL_CREATE_FOCUS_SESSION_INPUT,
      id: 999,
    })
    expect('id' in parsed).toBe(false)
  })

  it.each(INVALID_CREATE_FOCUS_SESSION_INPUTS)(
    'rejects $label',
    ({ input }) => {
      const result = CreateFocusSessionInputSchema.safeParse(input)
      expect(result.success).toBe(false)
    }
  )
})

describe('UpdateFocusSessionInputSchema', () => {
  it('accepts a valid full replacement payload', () => {
    const parsed = UpdateFocusSessionInputSchema.parse(
      UPDATED_FOCUS_SESSION_INPUT
    )
    expect(parsed).toEqual(UPDATED_FOCUS_SESSION_INPUT)
  })

  it.each(INVALID_CREATE_FOCUS_SESSION_INPUTS)(
    'rejects $label',
    ({ input }) => {
      const result = UpdateFocusSessionInputSchema.safeParse(input)
      expect(result.success).toBe(false)
    }
  )
})

describe('FocusSessionSchema', () => {
  it('accepts a complete FocusSession DTO', () => {
    const parsed = FocusSessionSchema.parse(SAMPLE_FOCUS_SESSION)
    expect(parsed).toEqual(SAMPLE_FOCUS_SESSION)
  })

  it('accepts null values for optional fields as returned by SQLite', () => {
    const parsed = FocusSessionSchema.parse({
      ...SAMPLE_FOCUS_SESSION,
      topic: null,
      habitId: null,
      taskId: null,
      tags: null,
    })
    expect(parsed.topic).toBeNull()
    expect(parsed.habitId).toBeNull()
    expect(parsed.taskId).toBeNull()
    expect(parsed.tags).toBeNull()
  })

  it('rejects a FocusSession missing server-managed fields', () => {
    const result = FocusSessionSchema.safeParse(FULL_CREATE_FOCUS_SESSION_INPUT)
    expect(result.success).toBe(false)
  })
})
