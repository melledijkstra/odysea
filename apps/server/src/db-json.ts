export function serializeJsonFields<
  T extends Record<string, unknown>,
  K extends keyof T,
>(record: T, keys: readonly K[]): Record<string, unknown> {
  const result: Record<string, unknown> = { ...record }
  for (const key of keys) {
    const value = record[key]
    if (value !== undefined && value !== null) {
      result[key as string] = JSON.stringify(value)
    }
  }
  return result
}

export function parseJsonFields<T extends Record<string, unknown>>(
  row: Record<string, unknown>,
  keys: readonly (keyof T)[]
): T {
  const result: Record<string, unknown> = { ...row }
  for (const key of keys) {
    const value = row[key as string]
    if (typeof value === 'string') {
      result[key as string] = JSON.parse(value) as unknown
    }
  }
  return result as T
}
