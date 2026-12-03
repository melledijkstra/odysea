import { z } from 'zod'

export const PositiveIntSchema = z.number().int().positive()
export const IsoDateTimeSchema = z.iso.datetime({ offset: true })
export const TrimmedNonEmptyStringSchema = z.string().trim().min(1)
export const TagsSchema = z.array(TrimmedNonEmptyStringSchema)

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

export const BaseEntitySchema = z.object({
  id: PositiveIntSchema,
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
})

export type BaseEntity = z.infer<typeof BaseEntitySchema>
