import { z } from 'zod'
import {
  BaseEntitySchema,
  IsoDateTimeSchema,
  PositiveIntSchema,
  TagsSchema,
  TrimmedNonEmptyStringSchema,
} from './common'

const FocusSessionFieldsSchema = z.object({
  topic: TrimmedNonEmptyStringSchema.nullish(),
  startDateTime: IsoDateTimeSchema,
  endDateTime: IsoDateTimeSchema,
  totalDuration: PositiveIntSchema,
  habitId: PositiveIntSchema.nullish(),
  taskId: TrimmedNonEmptyStringSchema.nullish(),
  tags: TagsSchema.nullish(),
})

function hasValidDateRange(data: {
  startDateTime: string
  endDateTime: string
}): boolean {
  return Date.parse(data.endDateTime) >= Date.parse(data.startDateTime)
}

const DATE_RANGE_ERROR = {
  message: 'endDateTime must be greater than or equal to startDateTime',
  path: ['endDateTime'],
}

export const CreateFocusSessionInputSchema = FocusSessionFieldsSchema.refine(
  hasValidDateRange,
  DATE_RANGE_ERROR
)

export type CreateFocusSessionInput = z.infer<
  typeof CreateFocusSessionInputSchema
>

export const UpdateFocusSessionInputSchema = FocusSessionFieldsSchema.refine(
  hasValidDateRange,
  DATE_RANGE_ERROR
)

export type UpdateFocusSessionInput = z.infer<
  typeof UpdateFocusSessionInputSchema
>

export const FocusSessionSchema = FocusSessionFieldsSchema.extend(
  BaseEntitySchema.shape
).refine(hasValidDateRange, DATE_RANGE_ERROR)

export type FocusSession = z.infer<typeof FocusSessionSchema>
