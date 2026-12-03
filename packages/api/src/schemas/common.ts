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

/**
 * Payload type for creating or updating an entity (omits server-managed fields).
 */
export type EntityInput<T extends BaseEntity> = Omit<T, keyof BaseEntity>

/**
 * Derives a single entity schema (with server-managed id/createdAt/updatedAt)
 * and a reusable input schema (without server-managed fields) from one field definition,
 * avoiding separate create and update schemas per model.
 */
export function defineEntitySchemas<TShape extends z.ZodRawShape>(
  shape: TShape,
  refinement?: {
    check: (data: z.output<z.ZodObject<TShape>>) => boolean
    message: string
    path: string[]
  }
) {
  const baseInput = z.object(shape)
  const InputSchema = refinement
    ? baseInput.refine(refinement.check, {
        message: refinement.message,
        path: refinement.path,
      })
    : baseInput

  return {
    InputSchema,
    EntitySchema: BaseEntitySchema.and(InputSchema),
  }
}
