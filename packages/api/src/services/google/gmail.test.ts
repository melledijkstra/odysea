import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import { GoogleGmailApiClient, encodeMimeMessage } from './gmail'
import type { AuthClient } from '@melledijkstra/auth'
import type {
  GmailLabel,
  GmailSendMessageResponse,
} from '../../definitions/google'
import { createMockResponse } from '../../test-utils'

function decodeBase64UrlToUtf8(base64Url: string): string {
  const padded = base64Url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(base64Url.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function decodeBase64ToUtf8(base64: string): string {
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

describe('encodeMimeMessage', () => {
  it('encodes basic ASCII email into base64url RFC 2822 format', () => {
    const encoded = encodeMimeMessage({
      to: 'recipient@example.com',
      subject: 'Hello World',
      body: 'This is a plain text body.',
    })

    // Must be valid base64url (no +, /, or = padding)
    expect(encoded).not.toMatch(/[+/=]/)

    const decoded = decodeBase64UrlToUtf8(encoded)
    expect(decoded).toContain('To: recipient@example.com\r\n')
    expect(decoded).toContain('MIME-Version: 1.0\r\n')
    expect(decoded).toContain('Content-Type: text/plain; charset=utf-8\r\n')
    expect(decoded).toContain('\r\n\r\nThis is a plain text body.')

    const subjectMatch = decoded.match(/Subject: =\?utf-8\?B\?([^?]+)\?=/i)
    expect(subjectMatch).not.toBeNull()
    expect(decodeBase64ToUtf8(subjectMatch![1]!)).toBe('Hello World')
  })

  it('encodes UTF-8 subjects and bodies with emojis, accents, and CJK characters', () => {
    const subject = '🚀 Résumé — 日本語テスト'
    const body = 'Héllo 世界! Café ☕ & naïve résumé.'

    const encoded = encodeMimeMessage({
      to: 'utf8@example.com',
      subject,
      body,
    })

    expect(encoded).not.toMatch(/[+/=]/)

    const decoded = decodeBase64UrlToUtf8(encoded)
    const subjectMatch = decoded.match(/Subject: =\?utf-8\?B\?([^?]+)\?=/i)
    expect(subjectMatch).not.toBeNull()
    expect(decodeBase64ToUtf8(subjectMatch![1]!)).toBe(subject)
    expect(decoded.endsWith(`\r\n\r\n${body}`)).toBe(true)
  })

  it('produces base64url safe characters when standard base64 would contain +, /, and =', () => {
    // Byte patterns that produce '+' (0x3e), '/' (0x3f), and '=' padding in standard base64
    const body = '>>>??? subjects >>>??? a'
    const encoded = encodeMimeMessage({
      to: 'edge@example.com',
      subject: '>>>???',
      body,
    })

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
    const decoded = decodeBase64UrlToUtf8(encoded)
    expect(decoded.endsWith(`\r\n\r\n${body}`)).toBe(true)
  })

  it('supports optional from, cc, bcc, multiple recipients, and custom contentType', () => {
    const encoded = encodeMimeMessage({
      from: 'sender@example.com',
      to: ['a@example.com', 'b@example.com'],
      cc: 'cc@example.com',
      bcc: ['bcc1@example.com', 'bcc2@example.com'],
      subject: 'HTML Test',
      body: '<p>Hello</p>',
      contentType: 'text/html; charset=utf-8',
    })

    const decoded = decodeBase64UrlToUtf8(encoded)
    expect(decoded).toContain('From: sender@example.com\r\n')
    expect(decoded).toContain('To: a@example.com, b@example.com\r\n')
    expect(decoded).toContain('Cc: cc@example.com\r\n')
    expect(decoded).toContain('Bcc: bcc1@example.com, bcc2@example.com\r\n')
    expect(decoded).toContain('Content-Type: text/html; charset=utf-8\r\n')
    expect(decoded).toContain('\r\n\r\n<p>Hello</p>')
  })

  it('sanitizes CR/LF characters in headers to prevent header injection', () => {
    const encoded = encodeMimeMessage({
      to: 'victim@example.com\r\nBcc: attacker@example.com',
      subject: 'Line1\r\nInjected: yes',
      body: 'Body',
    })

    const decoded = decodeBase64UrlToUtf8(encoded)
    const [headerBlock] = decoded.split('\r\n\r\n')
    const headerLines = headerBlock!.split('\r\n')
    expect(headerLines.some((l) => l.startsWith('Bcc:'))).toBe(false)
    expect(headerLines.some((l) => l.startsWith('Injected:'))).toBe(false)
  })
})

describe('GoogleGmailApiClient', () => {
  let fetchSpy: MockInstance
  let mockAuthClient: AuthClient
  let client: GoogleGmailApiClient

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    mockAuthClient = {
      getAuthToken: vi.fn().mockResolvedValue('mock-token'),
    } as unknown as AuthClient
    client = new GoogleGmailApiClient(mockAuthClient)

    // Silence logger during tests
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('constructor', () => {
    it('accepts a raw token string', async () => {
      const tokenClient = new GoogleGmailApiClient('direct-token')
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: { id: 'INBOX', name: 'INBOX' } })
      )

      await tokenClient.getLabel('INBOX')
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer direct-token',
          }),
        })
      )
    })

    it('accepts a TokenProvider function', async () => {
      const providerClient = new GoogleGmailApiClient(
        async () => 'provider-token'
      )
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: { id: 'INBOX', name: 'INBOX' } })
      )

      await providerClient.getLabel('INBOX')
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer provider-token',
          }),
        })
      )
    })
  })

  describe('getLabel', () => {
    it('should return label details on success', async () => {
      const mockLabel: GmailLabel = {
        id: 'INBOX',
        name: 'INBOX',
        messagesTotal: 120,
        messagesUnread: 5,
        threadsTotal: 100,
        threadsUnread: 4,
      }
      fetchSpy.mockResolvedValue(createMockResponse({ data: mockLabel }))

      const result = await client.getLabel('INBOX')
      expect(result).toEqual(mockLabel)
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer mock-token',
          }),
        })
      )
    })

    it('should return undefined if the API request fails', async () => {
      fetchSpy.mockRejectedValue(new Error('Network error'))

      const result = await client.getLabel('INBOX')
      expect(result).toBeUndefined()
    })
  })

  describe('getUnreadCount', () => {
    it('should return messagesUnread from label', async () => {
      const mockLabel: GmailLabel = {
        id: 'INBOX',
        name: 'INBOX',
        messagesUnread: 12,
      }
      fetchSpy.mockResolvedValue(createMockResponse({ data: mockLabel }))

      const unread = await client.getUnreadCount('INBOX')
      expect(unread).toBe(12)
    })

    it('should return undefined if label cannot be fetched', async () => {
      fetchSpy.mockRejectedValue(new Error('API error'))

      const unread = await client.getUnreadCount('INBOX')
      expect(unread).toBeUndefined()
    })
  })

  describe('sendEmail', () => {
    it('should POST base64url-encoded MIME payload and return send response', async () => {
      const mockResponse: GmailSendMessageResponse = {
        id: 'msg-123',
        threadId: 'thread-456',
        labelIds: ['SENT'],
      }
      fetchSpy.mockResolvedValue(createMockResponse({ data: mockResponse }))

      const options = {
        to: 'user@example.com',
        subject: 'Workflow: Täsk ✅',
        body: 'Completed successfully!',
      }
      const result = await client.sendEmail(options)

      expect(result).toEqual(mockResponse)
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer mock-token',
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ raw: encodeMimeMessage(options) }),
        })
      )
    })

    it('should support a custom userId', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse({ data: { id: 'msg-1', threadId: 't-1' } })
      )

      await client.sendEmail(
        { to: 'a@b.com', subject: 'Hi', body: 'Body' },
        'custom-user'
      )

      expect(fetchSpy).toHaveBeenCalledWith(
        'https://gmail.googleapis.com/gmail/v1/users/custom-user/messages/send',
        expect.anything()
      )
    })

    it('should return undefined if sending fails', async () => {
      fetchSpy.mockRejectedValue(new Error('Send failed'))

      const result = await client.sendEmail({
        to: 'user@example.com',
        subject: 'Test',
        body: 'Body',
      })
      expect(result).toBeUndefined()
    })
  })
})
