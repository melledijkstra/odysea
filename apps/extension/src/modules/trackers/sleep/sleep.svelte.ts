import { AuthenticatedPollingTracker } from '../authenticated-polling-tracker.svelte'
import type { TrackerFactory } from '../tracker.svelte'
import type { SleepTracker } from '../types'
import { SLEEP_SCOPE } from '@/oauth2/scope-registry'
import { authState } from '@/oauth2/auth.state.svelte'
import { GoogleHealthApiClient } from '@melledijkstra/api'
import { formatDurationMinutes, hours } from '@melledijkstra/toolbox'

const STORAGE_KEY = 'googlehealth::sleep_minutes'

export class Sleep
  extends AuthenticatedPollingTracker<number>
  implements SleepTracker
{
  readonly id = 'sleep' as const
  readonly type = 'sleep' as const
  declare name: string

  private client = new GoogleHealthApiClient(authState.clients['google-health'])

  constructor(pinned: boolean = true, minutes?: number) {
    super({
      id: 'sleep',
      name: 'Sleep',
      pinned,
      icon: '/icons/google-health.svg',
      provider: 'google-health',
      scopes: [SLEEP_SCOPE],
      cacheKey: STORAGE_KEY,
      cacheTtlMs: hours(1),
      pollIntervalMs: hours(1),
    })
    this.name = 'Sleep'
    this.minutes = minutes
    this.init()
  }

  get minutes(): number | undefined {
    return this.data
  }

  set minutes(value: number | undefined) {
    this.data = value
  }

  protected async fetchRemote(): Promise<number | undefined> {
    return await this.client.getSleep()
  }

  setMinutes(minutes?: number) {
    this.minutes = minutes
  }

  static formatSleepMinutes(minutes?: number): string {
    return formatDurationMinutes(minutes)
  }

  formatValue(): string {
    return Sleep.formatSleepMinutes(this.minutes)
  }

  override toJSON(): SleepTracker {
    return {
      ...super.toJSON(),
      id: 'sleep',
      type: 'sleep',
    }
  }

  static fromDTO(dto: SleepTracker): Sleep {
    return new Sleep(dto.pinned)
  }
}

Sleep satisfies TrackerFactory<Sleep, SleepTracker>
