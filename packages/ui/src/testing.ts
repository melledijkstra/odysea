import { flushSync } from 'svelte'

export interface ScrollMetrics {
  scrollTop?: number
  clientHeight?: number
  scrollHeight?: number
  scrollLeft?: number
  clientWidth?: number
  scrollWidth?: number
}

export function setScrollMetrics(
  viewport: HTMLElement,
  {
    scrollTop = 0,
    clientHeight = 400,
    scrollHeight = 1000,
    scrollLeft = 0,
    clientWidth = 400,
    scrollWidth = 400,
  }: ScrollMetrics = {}
) {
  Object.defineProperty(viewport, 'scrollTop', {
    value: scrollTop,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(viewport, 'clientHeight', {
    value: clientHeight,
    configurable: true,
  })
  Object.defineProperty(viewport, 'scrollHeight', {
    value: scrollHeight,
    configurable: true,
  })
  Object.defineProperty(viewport, 'scrollLeft', {
    value: scrollLeft,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(viewport, 'clientWidth', {
    value: clientWidth,
    configurable: true,
  })
  Object.defineProperty(viewport, 'scrollWidth', {
    value: scrollWidth,
    configurable: true,
  })
}

export function scrollViewport(
  viewport: HTMLElement,
  metrics: ScrollMetrics = {}
) {
  setScrollMetrics(viewport, metrics)
  viewport.dispatchEvent(new Event('scroll'))
  flushSync()
}

export function scrollViewportToBottom(
  viewport: HTMLElement,
  overrides: ScrollMetrics = {}
) {
  const clientHeight = overrides.clientHeight ?? 400
  const scrollHeight = overrides.scrollHeight ?? 1000
  scrollViewport(viewport, {
    clientHeight,
    scrollHeight,
    scrollTop: overrides.scrollTop ?? scrollHeight - clientHeight,
    ...overrides,
  })
}
