import { AuthenticatedPollingTracker } from '../authenticated-polling-tracker.svelte'
import type { TrackerFactory } from '../tracker.svelte'
import type { GmailTracker } from '../types'
import { GMAIL_SCOPE } from '@/oauth2/scope-registry'
import { authState } from '@/oauth2/auth.state.svelte'
import { GoogleGmailApiClient } from '@melledijkstra/api'
import { minutes, seconds } from '@melledijkstra/toolbox'

const STORAGE_KEY = 'google::gmail_unread'

export class Gmail
  extends AuthenticatedPollingTracker<number>
  implements GmailTracker
{
  readonly id = 'gmail' as const
  readonly type = 'gmail' as const
  declare name: string

  private client = new GoogleGmailApiClient(authState.clients.google)

  constructor(pinned: boolean = true) {
    super({
      id: 'gmail',
      name: 'Gmail',
      pinned,
      icon: '/icons/google-gmail.svg',
      provider: 'google',
      scopes: [GMAIL_SCOPE],
      cacheKey: STORAGE_KEY,
      cacheTtlMs: seconds(30),
      pollIntervalMs: minutes(1),
    })
    this.name = 'Gmail'
    this.init()
  }

  get unread(): number | undefined {
    return this.data
  }

  set unread(value: number | undefined) {
    this.data = value
  }

  override onclick() {
    window.open('https://mail.google.com/mail', '_blank', 'noopener,noreferrer')
  }

  protected async fetchRemote(): Promise<number | undefined> {
    return await this.client.getUnreadCount('INBOX')
  }

  setUnread(unread?: number) {
    this.unread = unread
  }

  formatValue(): string {
    if (this.unread === undefined || this.unread < 0) {
      return 'No data'
    }

    return `${this.unread} unread`
  }

  override toJSON(): GmailTracker {
    return {
      ...super.toJSON(),
      id: 'gmail',
      type: 'gmail',
    }
  }

  static fromDTO(dto: GmailTracker): Gmail {
    return new Gmail(dto.pinned)
  }
}

Gmail satisfies TrackerFactory<Gmail, GmailTracker>
