<script lang="ts">
  import { ScrollArea, type WithoutChild } from 'bits-ui'

  export type ScrollAreaProps = WithoutChild<ScrollArea.RootProps> & {
    orientation: 'vertical' | 'horizontal' | 'both'
    viewportClasses?: string
    scrollbarClasses?: string
    thumbClasses?: string
    onReachEnd?: () => void
    reachEndThreshold?: number
  }

  let {
    ref = $bindable(null),
    orientation = 'vertical',
    viewportClasses,
    scrollbarClasses,
    thumbClasses,
    onReachEnd,
    reachEndThreshold = 100,
    children,
    ...restProps
  }: ScrollAreaProps = $props()

  let hasReachedEnd = false
  let lastScrollSize = 0

  function handleViewportScroll(event: Event) {
    if (!onReachEnd) return
    const viewport = event.currentTarget as HTMLElement
    const threshold = Math.max(0, reachEndThreshold)
    const isHorizontal = orientation === 'horizontal'
    const scrollPos = isHorizontal ? viewport.scrollLeft : viewport.scrollTop
    const clientSize = isHorizontal
      ? viewport.clientWidth
      : viewport.clientHeight
    const scrollSize = isHorizontal
      ? viewport.scrollWidth
      : viewport.scrollHeight

    if (scrollSize <= clientSize) {
      hasReachedEnd = false
      lastScrollSize = scrollSize
      return
    }

    if (hasReachedEnd && scrollSize > lastScrollSize + threshold) {
      hasReachedEnd = false
    }

    const isNearEnd = scrollSize - (scrollPos + clientSize) <= threshold
    if (isNearEnd && !hasReachedEnd) {
      hasReachedEnd = true
      lastScrollSize = scrollSize
      onReachEnd()
    } else if (!isNearEnd) {
      hasReachedEnd = false
      lastScrollSize = scrollSize
    }
  }
</script>

{#snippet Scrollbar({
  orientation,
}: {
  orientation: 'vertical' | 'horizontal'
})}
  <ScrollArea.Scrollbar
    {orientation}
    class={[
      'bg-gray-100 dark:bg-gray-800 data-[state=visible]:animate-in data-[state=hidden]:animate-out data-[state=hidden]:fade-out data-[state=visible]:fade-in flex w-1 touch-none select-none rounded-full transition-all duration-200',
      'hover:bg-gray-200 dark:hover:bg-gray-700 hover:w-2',
      scrollbarClasses,
    ]}
  >
    <ScrollArea.Thumb
      class={['bg-gray-500 dark:bg-gray-400 flex-1 rounded-full', thumbClasses]}
    />
  </ScrollArea.Scrollbar>
{/snippet}

<ScrollArea.Root
  bind:ref
  scrollHideDelay={10}
  {...restProps}
  class={['relative overflow-hidden', restProps.class]}
>
  <ScrollArea.Viewport
    class={['h-full w-full', viewportClasses]}
    onscroll={handleViewportScroll}
  >
    {@render children?.()}
  </ScrollArea.Viewport>
  {#if orientation === 'vertical' || orientation === 'both'}
    {@render Scrollbar({ orientation: 'vertical' })}
  {/if}
  {#if orientation === 'horizontal' || orientation === 'both'}
    {@render Scrollbar({ orientation: 'horizontal' })}
  {/if}
  <ScrollArea.Corner />
</ScrollArea.Root>
