<script lang="ts">
  import type { Snippet } from 'svelte'
  import { ContextMenu, type WithoutChild } from 'bits-ui'

  export type ContextMenuProps = ContextMenu.RootProps & {
    open?: boolean
    heading?: string
    items: {
      label: string
      onSelect: (label: string) => void
    }[]
    triggerProps?: WithoutChild<ContextMenu.TriggerProps>
    contentProps?: WithoutChild<ContextMenu.ContentProps>
    children: Snippet
  }

  let {
    open = $bindable(false),
    children,
    heading,
    items,
    contentProps,
    triggerProps,
    ...restProps
  }: ContextMenuProps = $props()
</script>

<ContextMenu.Root bind:open {...restProps}>
  <ContextMenu.Trigger {...triggerProps}>
    {@render children()}
  </ContextMenu.Trigger>
  <ContextMenu.Portal>
    <ContextMenu.Content {...contentProps} class="menu">
      <ContextMenu.Group class="flex flex-col gap-1">
        {#if heading}
          <ContextMenu.GroupHeading class="menu-group-heading"
            >{heading}</ContextMenu.GroupHeading
          >
        {/if}
        {#each items as item (item.label)}
          <ContextMenu.Item
            onSelect={() => item.onSelect(item.label)}
            class="menu-item"
          >
            {item.label}
          </ContextMenu.Item>
        {/each}
      </ContextMenu.Group>
    </ContextMenu.Content>
  </ContextMenu.Portal>
</ContextMenu.Root>
