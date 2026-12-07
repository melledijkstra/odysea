import { vi } from 'vitest'
import {
  CrossTabLock,
  type BroadcastChannelLike,
  type CrossTabLockOptions,
  type LockManagerLike,
  type TabLockMessage,
} from '@/utils/crossTabLock'

export function createSimulatedTabLockEnv(defaultLockName = 'test-tab-lock') {
  const heldLocks = new Set<string>()
  const channelsByName = new Map<string, Set<BroadcastChannelLike>>()

  const lockManager: LockManagerLike = {
    request: vi.fn(
      async (
        name: string,
        options: LockOptions,
        callback: (lock: Lock | null) => Promise<void> | void
      ) => {
        if (options.ifAvailable && heldLocks.has(name)) {
          await callback(null)
          return
        }

        heldLocks.add(name)
        try {
          await callback({ name, mode: options.mode ?? 'exclusive' })
        } finally {
          heldLocks.delete(name)
        }
      }
    ),
  }

  function createChannel(name: string): BroadcastChannelLike {
    let peers = channelsByName.get(name)
    if (!peers) {
      peers = new Set()
      channelsByName.set(name, peers)
    }

    let closed = false
    const channel: BroadcastChannelLike = {
      onmessage: null,
      postMessage(message: TabLockMessage) {
        if (closed) return
        const currentPeers = channelsByName.get(name)
        if (!currentPeers) return
        for (const peer of currentPeers) {
          if (peer !== channel && peer.onmessage) {
            queueMicrotask(() => {
              peer.onmessage?.({ data: message } as MessageEvent<unknown>)
            })
          }
        }
      },
      close() {
        closed = true
        channelsByName.get(name)?.delete(channel)
      },
    }

    peers.add(channel)
    return channel
  }

  function createLock(overrides: Partial<CrossTabLockOptions> = {}) {
    return new CrossTabLock({
      lockName: defaultLockName,
      lockManager,
      createChannel,
      ...overrides,
    })
  }

  return {
    lockManager,
    createChannel,
    createLock,
    heldLocks,
    channelsByName,
  }
}

export async function flushMicrotasks(ticks = 6): Promise<void> {
  for (let i = 0; i < ticks; i++) {
    await Promise.resolve()
  }
}
