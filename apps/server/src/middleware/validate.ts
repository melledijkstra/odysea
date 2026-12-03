import type { Response } from 'express'
import type { z } from 'zod'

export interface ValidationIssue {
  path: (string | number)[]
  message: string
}

function formatZodIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.filter(
      (segment): segment is string | number =>
        typeof segment === 'string' || typeof segment === 'number'
    ),
    message: issue.message,
  }))
}

function parseOrRespond<TSchema extends z.ZodType>(
  schema: TSchema,
  data: unknown,
  errorMessage: string,
  res: Response
): z.output<TSchema> | undefined {
  const result = schema.safeParse(data)
  if (!result.success) {
    res.status(400).json({
      error: errorMessage,
      details: formatZodIssues(result.error),
    })
    return undefined
  }
  return result.data
}

export function parseParams<TSchema extends z.ZodType>(
  schema: TSchema,
  params: unknown,
  res: Response,
  errorMessage = 'Invalid route parameters'
): z.output<TSchema> | undefined {
  return parseOrRespond(schema, params, errorMessage, res)
}

export function parseBody<TSchema extends z.ZodType>(
  schema: TSchema,
  body: unknown,
  res: Response,
  errorMessage = 'Invalid request body'
): z.output<TSchema> | undefined {
  return parseOrRespond(schema, body, errorMessage, res)
}
