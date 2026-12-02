import type { Snippet } from 'svelte'
import type { ClassValue } from 'svelte/elements'

export type SearchBarItem = {
  id?: string | number
  label: string
  description?: string
}

export type SearchBarItemSnippetProps<T = SearchBarItem> = {
  item: T
  active: boolean
  index: number
}

export type SearchBarProps<T = SearchBarItem> = {
  value?: string
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  ariaLabel?: string
  icon?: string
  clearAriaLabel?: string
  /**
   * Keyboard shortcut key to focus the search input (e.g., `'/'` or `'k'`).
   */
  shortcut?: string
  /**
   * Require Cmd (Mac) or Ctrl (Windows/Linux) modifier with `shortcut`.
   */
  shortcutMeta?: boolean
  /**
   * Custom display label for the keyboard shortcut badge (e.g., `'⌘K'` or `'/'`).
   */
  shortcutLabel?: string
  /**
   * Autocomplete / dropdown items. When defined, dropdown behavior is enabled.
   */
  items?: T[]
  /**
   * Controls whether the autocomplete dropdown is open.
   */
  open?: boolean
  getItemKey?: (item: T, index: number) => string | number
  getItemLabel?: (item: T) => string
  getItemDescription?: (item: T) => string | undefined
  /**
   * Custom snippet to render each dropdown item.
   */
  itemSnippet?: Snippet<[SearchBarItemSnippetProps<T>]>
  /**
   * Text displayed when the dropdown is open with a non-empty query and `items` is empty.
   */
  emptyText?: string
  /**
   * Text displayed in the dropdown while `loading` is true and no items are rendered.
   */
  loadingText?: string
  /**
   * Whether selecting an item closes the dropdown. Defaults to `true`.
   */
  closeOnSelect?: boolean
  id?: string
  class?: ClassValue
  inputClass?: ClassValue
  dropdownClass?: ClassValue
  onchange?: (value: string) => void
  onsubmit?: (value: string) => void
  onclear?: () => void
  onselect?: (item: T) => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function defaultGetItemKey<T>(item: T, index: number): string | number {
  if (isRecord(item)) {
    const id = item['id']
    if (typeof id === 'string' || typeof id === 'number') {
      return id
    }
  }
  return index
}

export function defaultGetItemLabel<T>(item: T): string {
  if (typeof item === 'string') {
    return item
  }
  if (isRecord(item) && typeof item['label'] === 'string') {
    return item['label']
  }
  return String(item)
}

export function defaultGetItemDescription<T>(item: T): string | undefined {
  if (isRecord(item) && typeof item['description'] === 'string') {
    return item['description']
  }
  return undefined
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tagName = target.tagName
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true
  }
  return (
    target.isContentEditable ||
    target.getAttribute('contenteditable') === 'true'
  )
}

export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: string,
  shortcutMeta: boolean
): boolean {
  if (event.defaultPrevented || event.altKey) {
    return false
  }
  if (event.key.toLowerCase() !== shortcut.toLowerCase()) {
    return false
  }
  if (shortcutMeta) {
    return event.metaKey || event.ctrlKey
  }
  return !event.metaKey && !event.ctrlKey
}

export function formatShortcutLabel(
  shortcut: string,
  shortcutMeta: boolean,
  shortcutLabel?: string
): string {
  if (shortcutLabel) {
    return shortcutLabel
  }
  return shortcutMeta ? `⌘${shortcut.toUpperCase()}` : shortcut
}

export function getNextActiveIndex(
  currentIndex: number,
  length: number,
  direction: 'down' | 'up'
): number {
  if (length <= 0) {
    return -1
  }
  if (direction === 'down') {
    return currentIndex < 0 ? 0 : (currentIndex + 1) % length
  }
  return currentIndex <= 0 ? length - 1 : currentIndex - 1
}
