import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendEmail } from './send-email.js'
import {
  mockActionContext,
  mockGmailSendResponse,
  mockGoogleAccount,
} from '../fixtures/actions.js'

describe('sendEmail', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends an email via GoogleGmailApiClient with bearer token and raw MIME payload', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockGmailSendResponse), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    )

    await sendEmail(mockActionContext, {
      userInfo: {
        email: mockGoogleAccount.email,
        name: mockGoogleAccount.name,
      },
      token: 'test-gmail-token',
    })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] ?? []
    expect(url).toBe(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
    )
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual(
      expect.objectContaining({
        Authorization: 'Bearer test-gmail-token',
        'Content-Type': 'application/json',
      })
    )

    const parsedBody = JSON.parse(String(init?.body)) as { raw: string }
    const decoded = Buffer.from(parsedBody.raw, 'base64url').toString('utf8')
    expect(decoded).toContain(`To: ${mockGoogleAccount.email}`)
    expect(decoded).toContain(`Hello ${mockGoogleAccount.name},`)
    expect(decoded).toContain(mockActionContext.workflowName)
    expect(decoded).toContain(mockActionContext.reason)
  })

  it('throws when recipient email address is missing', async () => {
    await expect(
      sendEmail(mockActionContext, {
        userInfo: { name: mockGoogleAccount.name },
        token: 'test-gmail-token',
      })
    ).rejects.toThrow(/recipient email address is missing/)
  })

  it('throws when Gmail API does not return a response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Forbidden', { status: 403 })
    )

    await expect(
      sendEmail(mockActionContext, {
        userInfo: {
          email: mockGoogleAccount.email,
          name: mockGoogleAccount.name,
        },
        token: 'invalid-token',
      })
    ).rejects.toThrow(/Failed to send email/)
  })
})
