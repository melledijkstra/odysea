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
