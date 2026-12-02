import { z } from 'zod'

const PositiveIntSchema = z.number().int().positive()
const IsoDateTimeSchema = z.iso.datetime({ offset: true })

export const IdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, 'ID must be a positive integer')
    .transform((value) => Number.parseInt(value, 10))
    .refine(
      (value) => value > 0 && Number.isSafeInteger(value),
      'ID must be a positive safe integer'
    ),
})

export type IdParam = z.infer<typeof IdParamSchema>

const FocusSessionFieldsSchema = z.object({
  topic: z.string().trim().min(1).optional(),
  startDateTime: IsoDateTimeSchema,
  endDateTime: IsoDateTimeSchema,
  totalDuration: PositiveIntSchema,
  habitId: PositiveIntSchema.optional(),
  taskId: z.string().trim().min(1).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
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

export const FocusSessionSchema = FocusSessionFieldsSchema.extend({
  id: PositiveIntSchema,
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
}).refine(hasValidDateRange, DATE_RANGE_ERROR)

export type FocusSession = z.infer<typeof FocusSessionSchema>
