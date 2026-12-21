<script lang="ts" module>
  import type { SearchBarItem, SearchBarProps } from './search-bar.ts'
</script>

<script lang="ts" generics="T = SearchBarItem">
  import { mdiClose, mdiMagnify } from '@mdi/js'
  import { Popover } from 'bits-ui'
  import { isEditableTarget, matchesShortcut } from '../utils/web.ts'
  import Icon from './Icon.svelte'
  import IconButton from './IconButton.svelte'
  import Spinner from './Spinner.svelte'
  import {
    defaultGetItemDescription,
    defaultGetItemKey,
    defaultGetItemLabel,
    formatShortcutLabel,
    getNextActiveIndex,
  } from './search-bar.ts'

  let {
    value = $bindable(''),
    placeholder = 'Search...',
    disabled = false,
    loading = false,
    ariaLabel = 'Search',
    icon = mdiMagnify,
    clearAriaLabel = 'Clear search',
    shortcut,
    shortcutMeta = false,
    shortcutLabel,
    items,
    open = $bindable(false),
    getItemKey = defaultGetItemKey,
    getItemLabel = defaultGetItemLabel,
    getItemDescription = defaultGetItemDescription,
    itemSnippet,
    emptyText = 'No results found',
    loadingText = 'Searching...',
    closeOnSelect = true,
    id,
    class: className,
    inputClass,
    dropdownClass,
    onchange,
    onsubmit,
    onclear,
    onselect,
  }: SearchBarProps<T> = $props()

  const generatedId = $props.id()
  const inputId = $derived(id ?? `${generatedId}-input`)
  const listboxId = $derived(`${generatedId}-listbox`)

  let inputWrapperEl = $state<HTMLDivElement | null>(null)
  let inputEl = $state<HTMLInputElement | null>(null)
  let isFocused = $state(false)
  let activeIndex = $state(-1)

  const hasDropdown = $derived(items !== undefined)
  const itemList = $derived(items ?? [])
  const showDropdown = $derived(
    hasDropdown &&
      open &&
      !disabled &&
      (itemList.length > 0 || loading || value.trim().length > 0)
  )
  const activeOptionId = $derived(
    showDropdown && activeIndex >= 0 && activeIndex < itemList.length
      ? `${listboxId}-option-${activeIndex}`
      : undefined
  )
  const showClearButton = $derived(value.length > 0 && !disabled)
  const showShortcutBadge = $derived(
    Boolean(shortcut) && !isFocused && value.length === 0 && !disabled
  )
  const resolvedShortcutLabel = $derived(
    shortcut ? formatShortcutLabel(shortcut, shortcutMeta, shortcutLabel) : ''
  )

  $effect(() => {
    if (!showDropdown || activeIndex >= itemList.length) {
      activeIndex = -1
    }
  })

  function handleInput(
    event: Event & { currentTarget: EventTarget & HTMLInputElement }
  ) {
    const nextValue = event.currentTarget.value
    value = nextValue
    if (hasDropdown) {
      open = true
    }
    activeIndex = -1
    onchange?.(nextValue)
  }

  function handleFocus() {
    isFocused = true
    if (hasDropdown) {
      open = true
    }
  }

  function handleBlur() {
    isFocused = false
    if (!showDropdown) {
      open = false
    }
  }

  function clearValue(refocus: boolean) {
    value = ''
    activeIndex = -1
    onclear?.()
    onchange?.('')
    if (refocus) {
      inputEl?.focus()
    }
  }

  function selectItem(item: T) {
    onselect?.(item)
    if (closeOnSelect) {
      open = false
      activeIndex = -1
    }
  }

  function handleKeydown(
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }
  ) {
    if (event.key === 'ArrowDown') {
      if (hasDropdown && itemList.length > 0) {
        event.preventDefault()
        if (!open) {
          open = true
          activeIndex = 0
        } else {
          activeIndex = getNextActiveIndex(activeIndex, itemList.length, 'down')
        }
      }
      return
    }

    if (event.key === 'ArrowUp') {
      if (hasDropdown && itemList.length > 0) {
        event.preventDefault()
        if (!open) {
          open = true
          activeIndex = itemList.length - 1
        } else {
          activeIndex = getNextActiveIndex(activeIndex, itemList.length, 'up')
        }
      }
      return
    }

    if (event.key === 'Enter') {
      if (showDropdown && activeIndex >= 0 && activeIndex < itemList.length) {
        const selected = itemList[activeIndex]
        if (selected !== undefined) {
          event.preventDefault()
          selectItem(selected)
          return
        }
      }
      onsubmit?.(value)
      return
    }

    if (event.key === 'Escape') {
      if (showDropdown) {
        event.preventDefault()
        open = false
        activeIndex = -1
      } else if (value.length > 0 && !disabled) {
        event.preventDefault()
        clearValue(false)
      }
    }
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (!shortcut || disabled) {
      return
    }
    if (isEditableTarget(event.target)) {
      return
    }
    if (matchesShortcut(event, shortcut, shortcutMeta)) {
      event.preventDefault()
      inputEl?.focus()
      inputEl?.select()
    }
  }

  function handlePopoverOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      open = false
      activeIndex = -1
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<Popover.Root open={showDropdown} onOpenChange={handlePopoverOpenChange}>
  <div class={['relative w-full', className]}>
    <div
      bind:this={inputWrapperEl}
      class={[
        'flex w-full items-center gap-2 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/30 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus-within:border-blue-500 dark:focus-within:ring-blue-500/30',
        disabled ? 'cursor-not-allowed opacity-60' : '',
      ]}
    >
      <span
        class="pointer-events-none flex shrink-0 items-center text-gray-500 dark:text-gray-400"
        aria-hidden="true"
      >
        <Icon path={icon} size={18} />
      </span>

      <input
        bind:this={inputEl}
        id={inputId}
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        {value}
        {placeholder}
        {disabled}
        aria-label={ariaLabel}
        aria-autocomplete={hasDropdown ? 'list' : undefined}
        aria-expanded={showDropdown}
        aria-controls={showDropdown ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
        oninput={handleInput}
        onfocus={handleFocus}
        onblur={handleBlur}
        onkeydown={handleKeydown}
        class={[
          'min-w-0 flex-1 border-none bg-transparent p-0 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 disabled:cursor-not-allowed dark:text-white dark:placeholder:text-gray-400',
          inputClass,
        ]}
      />

      {#if loading}
        <span
          class="flex shrink-0 items-center text-gray-500 dark:text-gray-300"
          aria-label="Loading"
        >
          <Spinner size={16} />
        </span>
      {/if}

      {#if showClearButton}
        <IconButton
          type="button"
          icon={mdiClose}
          size={16}
          aria-label={clearAriaLabel}
          onclick={() => clearValue(true)}
          class="shrink-0 p-0.5"
        />
      {/if}

      {#if showShortcutBadge}
        <kbd
          class="pointer-events-none hidden shrink-0 items-center rounded border border-gray-300 bg-white px-1.5 py-0.5 font-sans text-xs font-medium text-gray-500 sm:inline-flex dark:border-gray-500 dark:bg-gray-800 dark:text-gray-300"
        >
          {resolvedShortcutLabel}
        </kbd>
      {/if}
    </div>

    {#if showDropdown}
      <Popover.Portal>
        <Popover.Content
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          customAnchor={inputWrapperEl}
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          trapFocus={false}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          class={[
            'scrollbar z-50 max-h-72 w-(--bits-popover-anchor-width) overflow-y-auto rounded-lg border border-gray-200 bg-white p-1 shadow-md backdrop-blur-xs dark:border-gray-800 dark:bg-black/90',
            dropdownClass,
          ]}
        >
          {#if loading && itemList.length === 0}
            <div
              class="flex items-center justify-center gap-2 px-3 py-4 text-sm text-gray-500 dark:text-gray-400"
              role="status"
            >
              <Spinner size={16} />
              <span>{loadingText}</span>
            </div>
          {:else if itemList.length === 0}
            <div
              class="px-3 py-4 text-center text-sm text-gray-500 dark:text-gray-400"
            >
              {emptyText}
            </div>
          {:else}
            {#each itemList as item, index (getItemKey(item, index))}
              {@const active = index === activeIndex}
              {@const label = getItemLabel(item)}
              {@const description = getItemDescription(item)}
              <div
                id={`${listboxId}-option-${index}`}
                role="option"
                tabindex="-1"
                aria-selected={active}
                onpointerenter={() => {
                  activeIndex = index
                }}
                onmousedown={(event) => {
                  event.preventDefault()
                }}
                onclick={() => selectItem(item)}
                onkeydown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    selectItem(item)
                  }
                }}
                class={[
                  'cursor-pointer rounded-md px-2.5 py-2 text-sm text-gray-900 transition-colors select-none dark:text-white',
                  active
                    ? 'bg-gray-100 dark:bg-gray-800'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800',
                ]}
              >
                {#if itemSnippet}
                  {@render itemSnippet({ item, active, index })}
                {:else}
                  <div class="flex flex-col">
                    <span class="truncate font-medium">{label}</span>
                    {#if description}
                      <span
                        class="truncate text-xs text-gray-500 dark:text-gray-400"
                      >
                        {description}
                      </span>
                    {/if}
                  </div>
                {/if}
              </div>
            {/each}
          {/if}
        </Popover.Content>
      </Popover.Portal>
    {/if}
  </div>
</Popover.Root>
