import { type ComponentProps, flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ScrollArea from './ScrollArea.svelte'

function setScrollMetrics(
  viewport: HTMLElement,
  {
    scrollTop = 0,
    clientHeight = 400,
    scrollHeight = 1000,
    scrollLeft = 0,
    clientWidth = 400,
    scrollWidth = 400,
  }: {
    scrollTop?: number
    clientHeight?: number
    scrollHeight?: number
    scrollLeft?: number
    clientWidth?: number
    scrollWidth?: number
  }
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

function scrollViewport(
  viewport: HTMLElement,
  metrics: Parameters<typeof setScrollMetrics>[1]
) {
  setScrollMetrics(viewport, metrics)
  viewport.dispatchEvent(new Event('scroll'))
  flushSync()
}

describe('ScrollArea', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  function mountScrollArea(
    props: Partial<ComponentProps<typeof ScrollArea>> = {}
  ) {
    const onReachEnd = vi.fn()
    const component = mount(ScrollArea, {
      target,
      props: {
        orientation: 'vertical',
        onReachEnd,
        ...props,
      },
    })
    flushSync()

    const viewport = target.querySelector<HTMLElement>(
      '[data-scroll-area-viewport]'
    )
    expect(viewport).not.toBeNull()

    return {
      onReachEnd,
      viewport: viewport!,
      cleanup: () => unmount(component),
    }
  }

  it('calls onReachEnd when scrolled within the default threshold of the bottom', () => {
    const { onReachEnd, viewport, cleanup } = mountScrollArea()

    // 101px from bottom -> outside default 100px threshold
    scrollViewport(viewport, {
      scrollTop: 499,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).not.toHaveBeenCalled()

    // 100px from bottom -> inside default 100px threshold
    scrollViewport(viewport, {
      scrollTop: 500,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(1)

    cleanup()
  })

  it('respects a custom reachEndThreshold and does not fire when content does not overflow', () => {
    const { onReachEnd, viewport, cleanup } = mountScrollArea({
      reachEndThreshold: 40,
    })

    // Non-scrollable content (scrollHeight <= clientHeight)
    scrollViewport(viewport, {
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 300,
    })
    expect(onReachEnd).not.toHaveBeenCalled()

    // 50px from bottom -> outside 40px threshold
    scrollViewport(viewport, {
      scrollTop: 550,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).not.toHaveBeenCalled()

    // 40px from bottom -> inside 40px threshold
    scrollViewport(viewport, {
      scrollTop: 560,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(1)

    cleanup()
  })

  it('does not spam onReachEnd while staying near the bottom, and re-triggers after scrolling away or when content grows', () => {
    const { onReachEnd, viewport, cleanup } = mountScrollArea({
      reachEndThreshold: 100,
    })

    // Enter end zone
    scrollViewport(viewport, {
      scrollTop: 520,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(1)

    // Further scroll events and minor height jitter (e.g. footer/spinner mounting) should not re-trigger
    scrollViewport(viewport, {
      scrollTop: 560,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    scrollViewport(viewport, {
      scrollTop: 580,
      clientHeight: 400,
      scrollHeight: 1032,
    })
    scrollViewport(viewport, {
      scrollTop: 560,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(1)

    // Scroll back up outside threshold, then back into threshold -> re-triggers
    scrollViewport(viewport, {
      scrollTop: 400,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    scrollViewport(viewport, {
      scrollTop: 550,
      clientHeight: 400,
      scrollHeight: 1000,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(2)

    // Content grows substantially (e.g. next page appended) and user scrolls to new bottom -> re-triggers
    scrollViewport(viewport, {
      scrollTop: 1150,
      clientHeight: 400,
      scrollHeight: 1600,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(3)

    cleanup()
  })

  it('supports horizontal orientation', () => {
    const { onReachEnd, viewport, cleanup } = mountScrollArea({
      orientation: 'horizontal',
      reachEndThreshold: 50,
    })

    scrollViewport(viewport, {
      scrollLeft: 500,
      clientWidth: 400,
      scrollWidth: 1000,
      scrollHeight: 400,
      clientHeight: 400,
    })
    expect(onReachEnd).not.toHaveBeenCalled()

    scrollViewport(viewport, {
      scrollLeft: 560,
      clientWidth: 400,
      scrollWidth: 1000,
      scrollHeight: 400,
      clientHeight: 400,
    })
    expect(onReachEnd).toHaveBeenCalledTimes(1)

    cleanup()
  })
})
