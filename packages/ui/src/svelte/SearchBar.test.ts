import { createRawSnippet, flushSync, mount, unmount } from 'svelte'
import {
  dummyTracksFixture,
  searchItemsFixture,
  type DummyTrackItem,
} from '../fixtures/search-bar.ts'
import SearchBar from './SearchBar.svelte'
import type {
  SearchBarItem,
  SearchBarItemSnippetProps,
  SearchBarProps,
} from './search-bar.ts'

describe('SearchBar', () => {
  let target: HTMLDivElement
  const mounted: Record<string, unknown>[] = []

  function mountSearchBar<T = SearchBarItem>(props: SearchBarProps<T> = {}) {
    const instance = mount(SearchBar<T>, { target, props })
    mounted.push(instance)
    flushSync()
    return instance
  }

  function getListbox() {
    return document.body.querySelector('[role="listbox"]')
  }

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    while (mounted.length > 0) {
      const instance = mounted.pop()
      if (instance) {
        unmount(instance)
      }
    }
    target.remove()
    vi.useRealTimers()
  })

  describe('basic input, icon, and submit', () => {
    it('renders input with search icon, placeholder, and aria-label', () => {
      const component = mount(SearchBar, {
        target,
        props: {
          placeholder: 'Search library...',
          ariaLabel: 'Search library',
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')
      expect(input).not.toBeNull()
      expect(input?.placeholder).toBe('Search library...')
      expect(input?.getAttribute('aria-label')).toBe('Search library')
      expect(input?.getAttribute('role')).toBe('combobox')
      expect(target.querySelector('svg')).not.toBeNull()

      unmount(component)
    })

    it('invokes onchange when typing and onsubmit when pressing Enter', () => {
      const onchange = vi.fn()
      const onsubmit = vi.fn()

      const component = mount(SearchBar, {
        target,
        props: { onchange, onsubmit },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.value = 'ambient'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flushSync()

      expect(onchange).toHaveBeenCalledWith('ambient')

      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      )
      flushSync()

      expect(onsubmit).toHaveBeenCalledWith('ambient')

      unmount(component)
    })
  })

  describe('clear button', () => {
    it('shows clear button only when value is non-empty and not disabled', () => {
      const component = mount(SearchBar, {
        target,
        props: { value: '' },
      })
      flushSync()

      expect(
        target.querySelector('button[aria-label="Clear search"]')
      ).toBeNull()
      unmount(component)

      const disabledComponent = mount(SearchBar, {
        target,
        props: { value: 'hello', disabled: true },
      })
      flushSync()

      expect(
        target.querySelector('button[aria-label="Clear search"]')
      ).toBeNull()
      unmount(disabledComponent)
    })

    it('clears value, calls onclear and onchange, and refocuses input on click', () => {
      const onclear = vi.fn()
      const onchange = vi.fn()

      const component = mount(SearchBar, {
        target,
        props: { value: 'initial query', onclear, onchange },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      const clearButton = target.querySelector<HTMLButtonElement>(
        'button[aria-label="Clear search"]'
      )
      expect(clearButton).not.toBeNull()

      clearButton!.click()
      flushSync()

      expect(input.value).toBe('')
      expect(onclear).toHaveBeenCalledTimes(1)
      expect(onchange).toHaveBeenCalledWith('')
      expect(document.activeElement).toBe(input)

      unmount(component)
    })
  })

  describe('keyboard shortcut', () => {
    it('renders shortcut badge when unfocused and empty, and focuses input on keydown', () => {
      const component = mount(SearchBar, {
        target,
        props: { shortcut: '/' },
      })
      flushSync()

      const kbd = target.querySelector('kbd')
      expect(kbd).not.toBeNull()
      expect(kbd?.textContent?.trim()).toBe('/')

      const input = target.querySelector<HTMLInputElement>('input')!
      expect(document.activeElement).not.toBe(input)

      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: '/',
          bubbles: true,
          cancelable: true,
        })
      )
      flushSync()

      expect(document.activeElement).toBe(input)
      // Badge hides when focused
      expect(target.querySelector('kbd')).toBeNull()

      unmount(component)
    })

    it('supports meta/ctrl modifier shortcut and custom shortcutLabel', () => {
      const component = mount(SearchBar, {
        target,
        props: {
          shortcut: 'k',
          shortcutMeta: true,
          shortcutLabel: '⌘K',
        },
      })
      flushSync()

      const kbd = target.querySelector('kbd')
      expect(kbd?.textContent?.trim()).toBe('⌘K')

      const input = target.querySelector<HTMLInputElement>('input')!

      // Plain 'k' should NOT focus when shortcutMeta is true
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', bubbles: true })
      )
      flushSync()
      expect(document.activeElement).not.toBe(input)

      // Cmd+k (or Ctrl+k) SHOULD focus
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'k',
          metaKey: true,
          bubbles: true,
          cancelable: true,
        })
      )
      flushSync()
      expect(document.activeElement).toBe(input)

      unmount(component)
    })

    it('does not steal focus when another input or textarea is focused', () => {
      const otherInput = document.createElement('input')
      document.body.appendChild(otherInput)
      otherInput.focus()

      const component = mount(SearchBar, {
        target,
        props: { shortcut: '/' },
      })
      flushSync()

      const searchInput = target.querySelector<HTMLInputElement>('input')!
      otherInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: '/', bubbles: true })
      )
      flushSync()

      expect(document.activeElement).toBe(otherInput)
      expect(document.activeElement).not.toBe(searchInput)

      unmount(component)
      otherInput.remove()
    })
  })

  describe('autocomplete dropdown, keyboard navigation, and ARIA', () => {
    it('renders items on focus and supports ArrowDown, ArrowUp, wrap, and Enter selection', () => {
      const onselect = vi.fn()
      const onsubmit = vi.fn()

      const component = mount(SearchBar, {
        target,
        props: {
          items: searchItemsFixture,
          onselect,
          onsubmit,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      const listbox = document.body.querySelector('[role="listbox"]')
      expect(listbox).not.toBeNull()
      expect(target.querySelector('[role="listbox"]')).toBeNull()
      expect(input.getAttribute('aria-expanded')).toBe('true')
      expect(input.getAttribute('aria-controls')).toBe(listbox?.id)

      const options = document.body.querySelectorAll('[role="option"]')
      expect(options).toHaveLength(3)
      expect(options[0]?.textContent).toContain('Northern Lights')
      expect(options[0]?.textContent).toContain('Ambient playlist')

      // ArrowDown -> index 0
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      )
      flushSync()
      expect(options[0]?.getAttribute('aria-selected')).toBe('true')
      expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id)

      // ArrowUp from 0 -> wraps to last item (index 2)
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
      )
      flushSync()
      expect(options[2]?.getAttribute('aria-selected')).toBe('true')
      expect(input.getAttribute('aria-activedescendant')).toBe(options[2]?.id)

      // ArrowDown from last -> wraps back to 0
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      )
      flushSync()
      expect(options[0]?.getAttribute('aria-selected')).toBe('true')

      // Enter selects highlighted item and closes dropdown by default
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      )
      flushSync()

      expect(onselect).toHaveBeenCalledTimes(1)
      expect(onselect).toHaveBeenCalledWith(searchItemsFixture[0])
      expect(onsubmit).not.toHaveBeenCalled()
      expect(document.body.querySelector('[role="listbox"]')).toBeNull()
      expect(input.getAttribute('aria-expanded')).toBe('false')

      unmount(component)
    })

    it('dismisses dropdown on Escape, then clears input on second Escape', () => {
      const onclear = vi.fn()
      const component = mount(SearchBar, {
        target,
        props: {
          value: 'north',
          items: searchItemsFixture,
          onclear,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

      // First Escape closes dropdown without clearing input
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      flushSync()
      expect(document.body.querySelector('[role="listbox"]')).toBeNull()
      expect(input.value).toBe('north')
      expect(onclear).not.toHaveBeenCalled()

      // Second Escape clears input
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      flushSync()
      expect(input.value).toBe('')
      expect(onclear).toHaveBeenCalledTimes(1)

      unmount(component)
    })

    it('closes dropdown on outside click while staying open on anchor clicks', () => {
      vi.useFakeTimers()

      const dispatchPointerDown = (el: EventTarget) => {
        el.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            clientX: 500,
            clientY: 500,
          })
        )
        vi.advanceTimersByTime(20)
        flushSync()
      }

      mountSearchBar({
        items: searchItemsFixture,
      })

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()
      expect(getListbox()).not.toBeNull()

      // Pointerdown inside the search bar anchor keeps dropdown open
      dispatchPointerDown(input)
      expect(getListbox()).not.toBeNull()

      // Pointerdown outside closes dropdown via bits-ui DismissibleLayer
      dispatchPointerDown(document.body)
      expect(getListbox()).toBeNull()
    })

    it('closes dropdown when Escape is pressed outside the input via bits-ui EscapeLayer', () => {
      mountSearchBar({
        items: searchItemsFixture,
      })

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()
      expect(getListbox()).not.toBeNull()

      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      flushSync()
      expect(getListbox()).toBeNull()
    })

    it('renders loading spinner and loading state when loading is true', () => {
      const component = mount(SearchBar, {
        target,
        props: {
          value: 'solar',
          items: [],
          loading: true,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      expect(target.querySelector('.animate-spin')).not.toBeNull()
      expect(
        document.body.querySelector('[role="listbox"]')?.textContent
      ).toContain('Searching...')

      unmount(component)
    })

    it('renders customizable emptyText when open with non-empty query and no items', () => {
      const component = mount(SearchBar, {
        target,
        props: {
          value: 'nonexistent',
          items: [],
          emptyText: 'No matching tracks',
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      expect(
        document.body.querySelector('[role="listbox"]')?.textContent
      ).toContain('No matching tracks')

      unmount(component)
    })

    it('supports generic items and custom itemSnippet rendering', () => {
      const onselect = vi.fn()
      const itemSnippet = createRawSnippet<
        [SearchBarItemSnippetProps<DummyTrackItem>]
      >((getProps) => ({
        render: () => {
          const { item, active } = getProps()
          return `<div class="custom-track" data-active="${active}"><span>${item.title}</span> — <span>${item.artist}</span> (${item.duration})</div>`
        },
      }))

      const component = mount(SearchBar<DummyTrackItem>, {
        target,
        props: {
          items: dummyTracksFixture,
          getItemKey: (track) => track.id,
          getItemLabel: (track) => track.title,
          itemSnippet,
          onselect,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      const customRows = document.body.querySelectorAll('.custom-track')
      expect(customRows).toHaveLength(3)
      expect(customRows[0]?.textContent).toContain('Solar Echoes')
      expect(customRows[0]?.textContent).toContain('The Placeholder Band')
      expect(customRows[0]?.textContent).toContain('3:42')

      // Click second option
      const options =
        document.body.querySelectorAll<HTMLElement>('[role="option"]')
      options[1]?.click()
      flushSync()

      expect(onselect).toHaveBeenCalledWith(dummyTracksFixture[1])

      unmount(component)
    })

    it('invokes onsubmit on Enter when dropdown is open with no highlighted item', () => {
      const onselect = vi.fn()
      const onsubmit = vi.fn()

      const component = mount(SearchBar, {
        target,
        props: {
          value: 'focus',
          items: searchItemsFixture,
          onselect,
          onsubmit,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      )
      flushSync()

      expect(onsubmit).toHaveBeenCalledWith('focus')
      expect(onselect).not.toHaveBeenCalled()

      unmount(component)
    })

    it('keeps dropdown open after selection when closeOnSelect is false', () => {
      const onselect = vi.fn()

      const component = mount(SearchBar, {
        target,
        props: {
          items: searchItemsFixture,
          closeOnSelect: false,
          onselect,
        },
      })
      flushSync()

      const input = target.querySelector<HTMLInputElement>('input')!
      input.dispatchEvent(new FocusEvent('focus', { bubbles: true }))
      flushSync()

      const options =
        document.body.querySelectorAll<HTMLElement>('[role="option"]')
      options[0]?.click()
      flushSync()

      expect(onselect).toHaveBeenCalledWith(searchItemsFixture[0])
      expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

      unmount(component)
    })

    it('ignores keyboard shortcut when a contenteditable element is focused', () => {
      const editable = document.createElement('div')
      editable.setAttribute('contenteditable', 'true')
      editable.tabIndex = 0
      document.body.appendChild(editable)
      editable.focus()

      const component = mount(SearchBar, {
        target,
        props: { shortcut: '/' },
      })
      flushSync()

      const searchInput = target.querySelector<HTMLInputElement>('input')!
      editable.dispatchEvent(
        new KeyboardEvent('keydown', { key: '/', bubbles: true })
      )
      flushSync()

      expect(document.activeElement).not.toBe(searchInput)

      unmount(component)
      editable.remove()
    })
  })
})
