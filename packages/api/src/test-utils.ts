export function createMockResponse<T = Record<string, unknown>>(
  overrides?: Partial<Response> & { data?: T }
): Response {
  const { data, ...rest } = overrides ?? {}
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: new Headers({ 'content-type': 'application/json' }),
    json: () => Promise.resolve(data !== undefined ? data : {}),
    ...rest,
  } as unknown as Response
}
