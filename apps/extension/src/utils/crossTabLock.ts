import { isRecord } from '@melledijkstra/toolbox'

export enum TabLockStatus {
  Pending = 'pending',
  Acquired = 'acquired',
  HeldByOther = 'held-by-other',
}

export enum TabLockMessageType {
  LockReleased = 'lock-released',
}

export type TabLockMessage = {
  type: TabLockMessageType
}

function isLockReleasedMessage(data: unknown): data is TabLockMessage {
  return isRecord(data) && data.type === TabLockMessageType.LockReleased
}

function createBroadcastChannel(name: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') {
    return null
  }
  try {
    return new BroadcastChannel(name)
  } catch {
    return null
  }
}

export class CrossTabLock {
  private channel: BroadcastChannel | null = null
  private acquired: boolean = false
  private releaseHold?: () => void
  private pendingAcquire?: Promise<boolean>
  private generation: number = 0

  constructor(
    private readonly lockName: string,
    private onLockReleasedCb?: () => void
  ) {}

  setOnLockReleased(callback?: () => void): void {
    this.onLockReleasedCb = callback
  }

  isAcquired(): boolean {
    return this.acquired
  }

  async acquire(): Promise<boolean> {
    if (this.acquired) return true
    if (this.pendingAcquire) return this.pendingAcquire

    this.ensureChannel()

    const lockManager =
      typeof navigator !== 'undefined' ? navigator.locks : null
    if (!lockManager) {
      this.acquired = true
      return true
    }

    const attemptGeneration = ++this.generation
    this.pendingAcquire = this.requestExclusiveLock(
      lockManager,
      attemptGeneration
    )

    try {
      return await this.pendingAcquire
    } finally {
      this.pendingAcquire = undefined
    }
  }

  release(): void {
    this.generation++
    const wasAcquired = this.acquired
    this.acquired = false

    const resolveHold = this.releaseHold
    this.releaseHold = undefined
    if (resolveHold) {
      resolveHold()
    }

    if (wasAcquired) {
      this.broadcastReleased()
    }
  }

  destroy(): void {
    this.release()
    if (this.channel) {
      this.channel.onmessage = null
      this.channel.close()
      this.channel = null
    }
  }

  private requestExclusiveLock(
    lockManager: LockManager,
    attemptGeneration: number
  ): Promise<boolean> {
    return new Promise<boolean>((resolveAcquire) => {
      const requestPromise = lockManager.request(
        this.lockName,
        { mode: 'exclusive', ifAvailable: true },
        (lock) => {
          if (!lock || this.generation !== attemptGeneration) {
            resolveAcquire(false)
            return
          }

          return new Promise<void>((resolveHold) => {
            this.acquired = true
            this.releaseHold = resolveHold
            resolveAcquire(true)
          })
        }
      )

      requestPromise.catch(() => {
        if (this.generation === attemptGeneration && !this.acquired) {
          this.acquired = true
          resolveAcquire(true)
        }
      })
    })
  }

  private ensureChannel(): void {
    if (this.channel) return
    const channel = createBroadcastChannel(`${this.lockName}:channel`)
    if (!channel) return

    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (!this.acquired && isLockReleasedMessage(event.data)) {
        this.onLockReleasedCb?.()
      }
    }
    this.channel = channel
  }

  private broadcastReleased(): void {
    try {
      this.channel?.postMessage({
        type: TabLockMessageType.LockReleased,
      } satisfies TabLockMessage)
    } catch {
      // Ignore broadcast errors during tab teardown
    }
  }
}
