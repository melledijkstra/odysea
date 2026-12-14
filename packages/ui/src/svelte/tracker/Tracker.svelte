<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  export type TrackerProps = {
    class?: HTMLAttributes<HTMLDivElement>['class']
    children?: Snippet
  } & HTMLAttributes<HTMLDivElement>

  let { class: className, children, ...props }: TrackerProps = $props()
</script>

<div
  class={[
    'group/tracker relative inline-block text-white dark:text-white px-1 rounded',
    props?.onclick ? 'cursor-pointer hover:bg-white/10 transition-colors' : '',
    className,
  ]}
  {...props}
>
  {@render children?.()}
</div>
