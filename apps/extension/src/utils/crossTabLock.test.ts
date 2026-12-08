import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { CrossTabLock } from './crossTabLock'
import { stubBrowserLockApis, flushMicrotasks } from '@/test-utils/crossTabLock'

describe('CrossTabLock', () => {
  let env: ReturnType<typeof stubBrowserLockApis>

  beforeEach(() => {
    env = stubBrowserLockApis()
  })

  afterEach(() => {
    env.restore()
  })

  it('acquires an available lock and holds it until release()', async () => {
    const lock = new CrossTabLock('test-lock')

    const acquired = await lock.acquire()

    expect(acquired).toBe(true)
    expect(lock.isAcquired()).toBe(true)
    expect(env.heldLocks.has('test-lock')).toBe(true)

    // Idempotent when already acquired
    expect(await lock.acquire()).toBe(true)
    expect(env.request).toHaveBeenCalledTimes(1)

    lock.release()
    await Promise.resolve()

    expect(lock.isAcquired()).toBe(false)
    expect(env.heldLocks.has('test-lock')).toBe(false)
  })

  it('prevents a second tab from acquiring the lock while held by the first tab', async () => {
    const tab1Lock = new CrossTabLock('test-lock')
    const tab2Lock = new CrossTabLock('test-lock')

    expect(await tab1Lock.acquire()).toBe(true)
    expect(await tab2Lock.acquire()).toBe(false)
    expect(tab2Lock.isAcquired()).toBe(false)
    expect(tab1Lock.isAcquired()).toBe(true)

    tab1Lock.destroy()
    tab2Lock.destroy()
  })

  it('notifies waiting tabs via BroadcastChannel on release so another tab can acquire ownership', async () => {
    const onTab2LockReleased = vi.fn()
    const tab1Lock = new CrossTabLock('test-lock')
    const tab2Lock = new CrossTabLock('test-lock', onTab2LockReleased)

    expect(await tab1Lock.acquire()).toBe(true)
    expect(await tab2Lock.acquire()).toBe(false)

    tab1Lock.release()
    await flushMicrotasks(2)

    expect(onTab2LockReleased).toHaveBeenCalledTimes(1)
    expect(await tab2Lock.acquire()).toBe(true)
    expect(tab2Lock.isAcquired()).toBe(true)

    tab1Lock.destroy()
    tab2Lock.destroy()
  })

  it('aborts acquisition and immediately releases lock if release() is called while acquire() is in-flight', async () => {
    let triggerGrant: (() => void) | undefined
    let lockHeld = false

    env.setNavigatorLocks({
      request: vi.fn(
        (
          name: string,
          options: LockOptions,
          callback: (lock: Lock | null) => Promise<void> | void
        ) =>
          new Promise<void>((resolveRequest) => {
            triggerGrant = async () => {
              lockHeld = true
              try {
                await callback({ name, mode: options.mode ?? 'exclusive' })
              } finally {
                lockHeld = false
                resolveRequest()
              }
            }
          })
      ) as unknown as LockManager['request'],
    })

    const lock = new CrossTabLock('test-lock')

    const acquirePromise = lock.acquire()
    lock.release()
    triggerGrant?.()

    expect(await acquirePromise).toBe(false)
    expect(lock.isAcquired()).toBe(false)
    expect(lockHeld).toBe(false)
  })

  it('releases lock and closes BroadcastChannel on destroy()', async () => {
    const lock = new CrossTabLock('test-lock')

    expect(await lock.acquire()).toBe(true)
    expect(env.channelsByName.get('test-lock:channel')?.size).toBe(1)

    lock.destroy()
    await Promise.resolve()

    expect(lock.isAcquired()).toBe(false)
    expect(env.heldLocks.has('test-lock')).toBe(false)
    expect(env.channelsByName.get('test-lock:channel')?.size).toBe(0)
  })

  it('falls back gracefully when Web Locks API is unavailable', async () => {
    env.setNavigatorLocks(undefined)
    const lock = new CrossTabLock('test-lock')

    expect(await lock.acquire()).toBe(true)
    expect(lock.isAcquired()).toBe(true)

    lock.release()
    expect(lock.isAcquired()).toBe(false)
  })

  it('falls back gracefully when lockManager.request rejects unexpectedly', async () => {
    env.setNavigatorLocks({
      request: vi
        .fn()
        .mockRejectedValue(
          new Error('SecurityError')
        ) as unknown as LockManager['request'],
    })

    const lock = new CrossTabLock('test-lock')

    expect(await lock.acquire()).toBe(true)
    expect(lock.isAcquired()).toBe(true)
    lock.destroy()
  })
})
