<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements'

  export type StatusProps = {
    status: boolean | null
    pinging?: boolean
  } & HTMLAttributes<HTMLDivElement>

  const { status = null, pinging, ...props }: StatusProps = $props()

  const pingColorClass = $derived.by(() => {
    if (status === null) return 'bg-gray-400'
    return status ? 'bg-green-500' : 'bg-red-500'
  })

  const dotColorClass = $derived.by(() => {
    if (status === null) return 'bg-gray-400 shadow-gray-300'
    return status
      ? 'bg-green-500 shadow-green-400'
      : 'bg-red-500 shadow-red-400'
  })
</script>

<div {...props} class={['relative flex size-5', props.class]}>
  {#if pinging}
    <span
      class={[
        'absolute inline-flex h-full w-full animate-ping rounded-full',
        pingColorClass,
      ]}
    ></span>
  {/if}
  <span
    class={[
      'relative inline-flex h-full w-full rounded-full',
      'transition-colors shadow-center',
      dotColorClass,
    ]}
  ></span>
</div>
