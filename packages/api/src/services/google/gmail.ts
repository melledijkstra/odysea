import { TokenBaseClient, type AuthOrToken } from '../../tokenbaseclient'
import type {
  GmailLabel,
  GmailSendMessageResponse,
  SendEmailOptions,
} from '../../definitions/google'

const BASE_URL = 'https://gmail.googleapis.com/gmail/v1'

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte)
  }
  return btoa(binary)
}

function utf8ToBase64(input: string): string {
  return bytesToBase64(new TextEncoder().encode(input))
}

function utf8ToBase64Url(input: string): string {
  const base64Url = utf8ToBase64(input)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
  let end = base64Url.length
  while (end > 0 && base64Url.codePointAt(end - 1) === 61) {
    end--
  }
  return base64Url.slice(0, end)
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

function formatAddressList(addresses: string | string[]): string {
  const list = Array.isArray(addresses) ? addresses : [addresses]
  return list.map(sanitizeHeaderValue).join(', ')
}

/**
 * Encodes email options into a Web/Node-portable RFC 2822 UTF-8 base64url string
 * suitable for the Gmail API `raw` message payload.
 */
export function encodeMimeMessage(options: SendEmailOptions): string {
  const subject = sanitizeHeaderValue(options.subject)
  const utf8Subject = `=?utf-8?B?${utf8ToBase64(subject)}?=`
  const contentType = sanitizeHeaderValue(
    options.contentType ?? 'text/plain; charset=utf-8'
  )

  const headers: string[] = []
  if (options.from) {
    headers.push(`From: ${sanitizeHeaderValue(options.from)}`)
  }
  headers.push(`To: ${formatAddressList(options.to)}`)
  if (options.cc) {
    headers.push(`Cc: ${formatAddressList(options.cc)}`)
  }
  if (options.bcc) {
    headers.push(`Bcc: ${formatAddressList(options.bcc)}`)
  }
  headers.push(
    `Subject: ${utf8Subject}`,
    'MIME-Version: 1.0',
    `Content-Type: ${contentType}`
  )

  const rawMessage = `${headers.join('\r\n')}\r\n\r\n${options.body}`
  return utf8ToBase64Url(rawMessage)
}

export class GoogleGmailApiClient extends TokenBaseClient {
  constructor(auth: AuthOrToken) {
    super(BASE_URL, auth)
  }

  /**
   * Retrieves label details including unread messages count.
   * @param labelId The label ID (default: 'INBOX')
   * @param userId The user ID (default: 'me')
   */
  async getLabel(
    labelId: string = 'INBOX',
    userId: string = 'me'
  ): Promise<GmailLabel | undefined> {
    return this.safeRequest<GmailLabel>(`/users/${userId}/labels/${labelId}`)
  }

  /**
   * Retrieves the number of unread emails for a specific label (default: 'INBOX').
   */
  async getUnreadCount(
    labelId: string = 'INBOX',
    userId: string = 'me'
  ): Promise<number | undefined> {
    const label = await this.getLabel(labelId, userId)
    return label?.messagesUnread
  }

  /**
   * Sends an email via the Gmail API using a portable RFC 2822 base64url payload.
   * @param options The email fields (to, subject, body, and optional headers)
   * @param userId The user ID (default: 'me')
   */
  async sendEmail(
    options: SendEmailOptions,
    userId: string = 'me'
  ): Promise<GmailSendMessageResponse | undefined> {
    const raw = encodeMimeMessage(options)
    return this.safeRequest<GmailSendMessageResponse>(
      `/users/${userId}/messages/send`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }),
      }
    )
  }
}
