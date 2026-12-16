import { flushSync } from 'svelte'

export function scrollViewportToBottom(
  viewport: HTMLElement,
  {
    clientHeight = 400,
    scrollHeight = 1000,
    scrollTop = scrollHeight - clientHeight,
  }: {
    clientHeight?: number
    scrollHeight?: number
    scrollTop?: number
  } = {}
) {
  Object.defineProperty(viewport, 'clientHeight', {
    value: clientHeight,
    configurable: true,
  })
  Object.defineProperty(viewport, 'scrollHeight', {
    value: scrollHeight,
    configurable: true,
  })
  Object.defineProperty(viewport, 'scrollTop', {
    value: scrollTop,
    configurable: true,
    writable: true,
  })
  viewport.dispatchEvent(new Event('scroll'))
  flushSync()
}
