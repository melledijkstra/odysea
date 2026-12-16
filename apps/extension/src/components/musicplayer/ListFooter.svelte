<script lang="ts">
  import { Button, Spinner } from '@melledijkstra/ui/svelte'

  const {
    isFetchingMore = false,
    error = null,
    onRetry,
  }: {
    isFetchingMore?: boolean
    error?: string | null
    onRetry?: () => void
  } = $props()
</script>

{#if isFetchingMore}
  <div
    class="flex items-center justify-center gap-2 p-2 text-xs text-white/60"
    role="status"
  >
    <Spinner size={16} aria-hidden="true" />
    <span>Loading more...</span>
  </div>
{:else if error}
  <div
    class="flex items-center justify-between gap-2 px-3 py-2 text-xs text-red-400"
    role="alert"
  >
    <span class="truncate">{error}</span>
    {#if onRetry}
      <Button
        class="px-2.5 py-1 text-xs bg-white/10 hover:bg-white/20 text-white rounded-sm shrink-0"
        onclick={onRetry}
      >
        Retry
      </Button>
    {/if}
  </div>
{/if}
