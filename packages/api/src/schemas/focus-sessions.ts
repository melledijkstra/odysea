import type { z } from 'zod'
import {
  defineEntitySchemas,
  IsoDateTimeSchema,
  PositiveIntSchema,
  TagsSchema,
  TrimmedNonEmptyStringSchema,
} from './common'

export const {
  EntitySchema: FocusSessionSchema,
  InputSchema: FocusSessionInputSchema,
} = defineEntitySchemas(
  {
    topic: TrimmedNonEmptyStringSchema.nullish(),
    startDateTime: IsoDateTimeSchema,
    endDateTime: IsoDateTimeSchema,
    totalDuration: PositiveIntSchema,
    habitId: PositiveIntSchema.nullish(),
    taskId: TrimmedNonEmptyStringSchema.nullish(),
    tags: TagsSchema.nullish(),
  },
  {
    check: (data) =>
      Date.parse(data.endDateTime) >= Date.parse(data.startDateTime),
    message: 'endDateTime must be greater than or equal to startDateTime',
    path: ['endDateTime'],
  }
)

export type FocusSession = z.infer<typeof FocusSessionSchema>
