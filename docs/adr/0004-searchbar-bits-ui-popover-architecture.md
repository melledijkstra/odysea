# 4. SearchBar Bits UI Primitive Architecture

Date: 2026-12-20

## Status

Accepted

## Context

`SearchBar` (`packages/ui/src/svelte/SearchBar.svelte`) was introduced in PR #388 as a generic, presentational search and autocomplete component (`generics="T = SearchBarItem"`) used by consumers such as `MusicPlayer` (for async Spotify track/playlist search). Its initial implementation hand-rolled:

- ARIA combobox/listbox semantics (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`, `role="option"`)
- Keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter` for item selection vs. query submission, two-step `Escape` to dismiss dropdown then clear input)
- Dropdown positioning (`absolute right-0 left-0`), open/close state management, and global `pointerdown`/`mousedown` outside-click dismissal

Because `@melledijkstra/ui` already depends on `bits-ui` (`^2.24.0`), issue #390 evaluated whether `SearchBar` should migrate to `bits-ui` primitives (`Combobox`, `Command`, or `Popover`) to reduce custom interaction/positioning boilerplate and support floating/portal rendering inside overflow-clipped containers (such as `MusicPlayer`'s `overflow-hidden` layout) while preserving the existing generic `SearchBar` API.

## Evaluation of `bits-ui` Primitives (`2.24.0`)

### 1. `bits-ui` `Combobox` (Rejected)

`Combobox` in `bits-ui` wraps `SelectRootState` with `isCombobox: true` and is designed as a searchable `<select>` form control rather than an action-oriented search bar:

- **Auto-highlights first item**: `SelectSingleRootState` calls `setHighlightedToFirstCandidate()` on open and after every `input` event. This breaks `SearchBar`'s contract where pressing `Enter` without explicitly navigating with arrow keys submits the raw query via `onsubmit(value)` rather than selecting item 0.
- **Mutates `inputValue` on selection**: `toggleItem()` unconditionally overwrites `inputValue` with the selected item's label. `SearchBar` leaves input mutation to the consumer via `onselect(item)` (e.g., `MusicPlayer` plays a track without replacing the search query).
- **Toggle/deselect and forced close**: In `type="single"`, `SelectItemState.handleSelect()` toggles an already-selected value back to `""` and unconditionally calls `handleClose()`, which conflicts with repeatable item actions and `closeOnSelect={false}`.
- **Pointer-event selection only**: `SelectItemState` selects on `pointerdown`/`pointerup` rather than `click`, which diverges from standard option `click` semantics.

### 2. `bits-ui` `Command` (Rejected)

`Command` supports `shouldFilter={false}` for external/async filtering as well as `Command.Loading` and `Command.Empty`, but is designed as an always-open command palette rather than a floating search dropdown:

- **No floating/portal layer**: `Command` has no built-in popper, portal, or outside-click dismissal, and hardcodes `aria-expanded="true"` on `Command.Input`.
- **DOM coupling prevents portaling**: `CommandRootState` queries `[data-command-item]` descendants inside its own root element, so portaling `Command.List` inside a `Popover.Portal` disconnects the items from `Command`'s keyboard navigation.
- **Always auto-selects first item**: `#selectFirstItem()` runs on mount and whenever `value` is empty, conflicting with `onsubmit(value)` on `Enter` with no active highlight.

### 3. `bits-ui` `Popover` + Lightweight Combobox/Listbox Semantics (Accepted)

Using `Popover.Root`, `Popover.Portal`, and `Popover.Content` solves the hardest parts of dropdown lifecycle and layout while preserving 100% of `SearchBar`'s generic API and interaction semantics:

- **Floating & portal positioning**: `Popover.Portal` renders the dropdown at `document.body`, escaping `overflow-hidden` containers like `MusicPlayer`. Anchoring via `customAnchor={inputWrapperEl}` aligns the dropdown to the full search bar wrapper and exposes `--bits-popover-anchor-width` so the listbox matches the search bar width automatically, with Floating UI collision avoidance (`avoidCollisions`, `collisionPadding`, `sideOffset`).
- **Outside-click dismissal**: `Popover.Content`'s `DismissibleLayer` automatically ignores pointer interactions within `customAnchor` (the input, icon, and clear button) and closes the dropdown on outside clicks, removing the custom `<svelte:window onpointerdown/onmousedown>` listeners.
- **Focus preservation**: Setting `trapFocus={false}`, `onOpenAutoFocus={(e) => e.preventDefault()}`, and `onCloseAutoFocus={(e) => e.preventDefault()}` keeps keyboard focus on the `<input>` at all times.
- **ARIA & keyboard compatibility**: `Popover.Content` merges user-supplied `role="listbox"`, `id={listboxId}`, and `aria-label={ariaLabel}` cleanly over its default `role="dialog"`. Custom combobox/listbox keyboard handling (`ArrowDown`, `ArrowUp`, `Enter` selection vs. `onsubmit`, two-step `Escape`), generic `T` typing, `itemSnippet`, external/async filtering, `closeOnSelect`, and global shortcut focus remain simple, explicit, and fully preserved.

## Decisions

1. **Migrate `SearchBar`'s dropdown layer to `bits-ui` `Popover` (`Popover.Root`, `Popover.Portal`, `Popover.Content`)** anchored to the search input wrapper (`customAnchor`) with `w-(--bits-popover-anchor-width)`, `trapFocus={false}`, and `role="listbox"`.
2. **Retain `SearchBar`'s lightweight ARIA combobox/listbox attributes and keyboard navigation** (`ArrowDown`/`ArrowUp`/`Enter`/`Escape` and `activeIndex`) instead of adopting `Combobox` or `Command`.
3. **Preserve `SearchBarProps<T>` with zero breaking prop API changes** — all props (`value`, `open`, `items`, `itemSnippet`, `getItemKey`, `getItemLabel`, `getItemDescription`, `closeOnSelect`, `shortcut`, `dropdownClass`, callbacks) remain unchanged. The only breaking DOM change is that `[role="listbox"]` now portals to `document.body` rather than rendering inside the host container, which affects DOM tests that scope queries to the mount target.

## Consequences

- **Positive**: Dropdown menus escape `overflow-hidden` and scrollable parent containers cleanly via Floating UI + `Popover.Portal`, and automatically flip/shift on viewport collisions.
- **Positive**: Removes custom window outside-click listeners and manual `absolute` dropdown positioning in favor of `bits-ui`'s battle-tested `DismissibleLayer` and `EscapeLayer`.
- **Positive**: Zero breaking changes for existing consumers (`MusicPlayer`, Storybook stories).
- **Negative**: Because the listbox is now portaled to `document.body`, DOM tests that previously queried `target.querySelector('[role="listbox"]')` must query `document.body` (matching other portaled `bits-ui` components in `@melledijkstra/ui`).
