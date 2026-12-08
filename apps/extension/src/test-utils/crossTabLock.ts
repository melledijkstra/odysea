import { vi } from 'vitest'

type FakeChannelInstance = {
  onmessage: ((event: MessageEvent<unknown>) => void) | null
  postMessage: (message: unknown) => void
  close: () => void
}

export function stubBrowserLockApis() {
  const heldLocks = new Set<string>()
  const channelsByName = new Map<string, Set<FakeChannelInstance>>()

  const request = vi.fn(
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
  )

  const originalLocksDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'locks'
  )

  const setNavigatorLocks = (locks: Partial<LockManager> | undefined) => {
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: locks,
    })
  }

  setNavigatorLocks({ request: request as unknown as LockManager['request'] })

  class FakeBroadcastChannel {
    onmessage: ((event: MessageEvent<unknown>) => void) | null = null
    private closed = false

    constructor(public readonly name: string) {
      let peers = channelsByName.get(name)
      if (!peers) {
        peers = new Set()
        channelsByName.set(name, peers)
      }
      peers.add(this)
    }

    postMessage(message: unknown) {
      if (this.closed) return
      const peers = channelsByName.get(this.name)
      if (!peers) return
      for (const peer of peers) {
        if (peer !== this && peer.onmessage) {
          queueMicrotask(() => {
            peer.onmessage?.({ data: message } as MessageEvent<unknown>)
          })
        }
      }
    }

    close() {
      this.closed = true
      channelsByName.get(this.name)?.delete(this)
    }
  }

  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel)

  function restore() {
    vi.unstubAllGlobals()
    if (originalLocksDescriptor) {
      Object.defineProperty(navigator, 'locks', originalLocksDescriptor)
    } else {
      Reflect.deleteProperty(navigator, 'locks')
    }
  }

  return {
    request,
    heldLocks,
    channelsByName,
    setNavigatorLocks,
    restore,
  }
}

export async function flushMicrotasks(ticks = 6): Promise<void> {
  for (let i = 0; i < ticks; i++) {
    await Promise.resolve()
  }
}
