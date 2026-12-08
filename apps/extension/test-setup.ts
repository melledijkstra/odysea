import { vi } from 'vitest'

const browser = await vi.hoisted(async () => {
  const { createWebExtensionMock } =
    await import('@melledijkstra/extension/testing')
  return createWebExtensionMock()
})

vi.stubGlobal('browser', browser)
vi.stubGlobal('chrome', browser)

vi.mock('webextension-polyfill', () => ({
  default: browser,
}))

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
