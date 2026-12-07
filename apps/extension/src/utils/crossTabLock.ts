import { isRecord } from '@melledijkstra/toolbox'

export type TabLockMessage = {
  type: 'lock-released'
}

export interface BroadcastChannelLike {
  postMessage(message: TabLockMessage): void
  close(): void
  onmessage: ((event: MessageEvent<unknown>) => void) | null
}

export interface LockManagerLike {
  request(
    name: string,
    options: LockOptions,
    callback: (lock: Lock | null) => Promise<void> | void
  ): Promise<void>
}

export interface CrossTabLockOptions {
  lockName: string
  lockManager?: LockManagerLike | null
  createChannel?: (name: string) => BroadcastChannelLike | null
  onLockReleased?: () => void
}

function defaultCreateChannel(name: string): BroadcastChannelLike | null {
  if (typeof BroadcastChannel === 'undefined') {
    return null
  }
  try {
    return new BroadcastChannel(name)
  } catch {
    return null
  }
}

function isLockReleasedMessage(data: unknown): data is TabLockMessage {
  return isRecord(data) && data.type === 'lock-released'
}

export class CrossTabLock {
  private readonly lockName: string
  private readonly lockManagerOverride?: LockManagerLike | null
  private readonly createChannelFn: (
    name: string
  ) => BroadcastChannelLike | null
  private onLockReleasedCb?: () => void

  private channel: BroadcastChannelLike | null = null
  private acquired: boolean = false
  private releaseHold?: () => void
  private pendingAcquire?: Promise<boolean>
  private generation: number = 0

  constructor(options: CrossTabLockOptions) {
    this.lockName = options.lockName
    this.lockManagerOverride = options.lockManager
    this.createChannelFn = options.createChannel ?? defaultCreateChannel
    this.onLockReleasedCb = options.onLockReleased
  }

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

    const lockManager = this.getLockManager()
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
    lockManager: LockManagerLike,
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

  private getLockManager(): LockManagerLike | null {
    if (this.lockManagerOverride !== undefined) {
      return this.lockManagerOverride
    }
    if (typeof navigator !== 'undefined' && navigator.locks) {
      return navigator.locks
    }
    return null
  }

  private ensureChannel(): void {
    if (this.channel) return
    const channel = this.createChannelFn(`${this.lockName}:channel`)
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
      this.channel?.postMessage({ type: 'lock-released' })
    } catch {
      // Ignore broadcast errors during tab teardown
    }
  }
}
