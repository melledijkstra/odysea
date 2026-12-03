import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushSync } from 'svelte'
import { AuthenticatedPollingTracker } from './authenticated-polling-tracker.svelte'
import { authState } from '@/oauth2/auth.state.svelte'
import { GMAIL_SCOPE } from '@/oauth2/scope-registry'

class TestPollingTracker extends AuthenticatedPollingTracker<number> {
  readonly type = 'test-polling' as const
  fetchRemoteMock = vi.fn<() => Promise<number>>()

  constructor(pollIntervalMs = 60_000) {
    super({
      id: 'test-polling',
      name: 'Test Polling',
      pinned: true,
      provider: 'google',
      scopes: [GMAIL_SCOPE],
      cacheKey: 'test::polling_value',
      cacheTtlMs: 30_000,
      pollIntervalMs,
    })
    this.init()
  }

  protected fetchRemote(): Promise<number> {
    return this.fetchRemoteMock()
  }

  formatValue(): string {
    return this.data !== undefined ? `${this.data}` : 'No data'
  }
}

describe('AuthenticatedPollingTracker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    authState.update('google', false, [])
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('reports needsAuth when required scope is missing', () => {
    const tracker = new TestPollingTracker()
    expect(tracker.authenticated).toBe(false)
    expect(tracker.needsAuth).toBe(true)
    expect(tracker.data).toBeUndefined()
    tracker.destroy()
  })

  it('fetches and caches data when authenticated and clears data on deauth', async () => {
    const tracker = new TestPollingTracker()
    tracker.fetchRemoteMock.mockResolvedValue(42)

    authState.update('google', true, [GMAIL_SCOPE])
    flushSync()
    await vi.waitFor(() => {
      expect(tracker.data).toBe(42)
    })
    expect(tracker.fetchRemoteMock).toHaveBeenCalledTimes(1)

    // Subsequent fetchData reads from cache
    await tracker.fetchData()
    expect(tracker.fetchRemoteMock).toHaveBeenCalledTimes(1)

    // Deauthenticating resets data to undefined
    authState.deauthenticated('google')
    flushSync()
    expect(tracker.data).toBeUndefined()

    tracker.destroy()
  })

  it('stops polling after destroy() is called', async () => {
    const tracker = new TestPollingTracker(1_000)
    tracker.fetchRemoteMock.mockResolvedValue(5)

    authState.update('google', true, [GMAIL_SCOPE])
    flushSync()
    await vi.waitFor(() => {
      expect(tracker.data).toBe(5)
    })

    tracker.destroy()
    localStorage.clear()
    tracker.fetchRemoteMock.mockClear()

    await vi.advanceTimersByTimeAsync(5_000)
    expect(tracker.fetchRemoteMock).not.toHaveBeenCalled()
  })
})
