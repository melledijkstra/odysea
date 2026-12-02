<script lang="ts">
  import { Button, IconButton } from '@melledijkstra/ui/svelte'
  import type { Note } from '@/db/notes'
  import type { Insertable } from '@melledijkstra/storage'
  import { mdiCheck, mdiContentCopy, mdiTrashCanOutline } from '@mdi/js'
  import { formatNoteDate, getWordCount } from './utils'

  export type NotesFormProps = {
    note?: Note | null
    onCreateNote: (note: Insertable<Note>) => Promise<void> | void
    onUpdateNote?: (note: Note) => Promise<void> | void
    onDeleteNote?: (id: number) => Promise<void> | void
  }

  const {
    note = null,
    onCreateNote,
    onUpdateNote,
    onDeleteNote,
  }: NotesFormProps = $props()

  let inputTitle = $state('')
  let inputText = $state('')
  let isConfirmingDelete = $state(false)
  let isCopied = $state(false)
  let isSaving = $state(false)

  $effect(() => {
    inputTitle = note?.title ?? ''
    inputText = note?.text ?? ''
    isConfirmingDelete = false
    isCopied = false
  })

  const hasContent = $derived(
    inputTitle.trim().length > 0 || inputText.trim().length > 0
  )
  const isDirty = $derived(
    note ? inputTitle !== note.title || inputText !== note.text : hasContent
  )
  const canSave = $derived(hasContent && isDirty && !isSaving)
  const wordCount = $derived(getWordCount(inputText))

  async function handleSave() {
    if (!canSave) return

    isSaving = true
    try {
      if (note) {
        await onUpdateNote?.({
          ...note,
          title: inputTitle,
          text: inputText,
        })
      } else {
        await onCreateNote({
          title: inputTitle,
          text: inputText,
        })
        inputTitle = ''
        inputText = ''
      }
    } finally {
      isSaving = false
    }
  }

  function handleDiscard() {
    if (!note) {
      inputTitle = ''
      inputText = ''
      return
    }
    inputTitle = note.title
    inputText = note.text
  }

  async function handleCopy() {
    const parts = [inputTitle.trim(), inputText.trim()].filter(Boolean)
    if (parts.length === 0) return

    try {
      await navigator.clipboard.writeText(parts.join('\n\n'))
      isCopied = true
      setTimeout(() => {
        isCopied = false
      }, 1500)
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  async function handleConfirmDelete() {
    if (!note) return
    isConfirmingDelete = false
    await onDeleteNote?.(note.id)
  }

  function handleKeydown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      handleSave()
    } else if (event.key === 'Escape' && isConfirmingDelete) {
      event.preventDefault()
      isConfirmingDelete = false
    }
  }
</script>

<section class="flex min-h-0 flex-1 flex-col">
  <!-- Top Toolbar -->
  <div
    class="flex items-center justify-between gap-2 border-b border-black/10 px-4 py-2 dark:border-white/10"
  >
    <div
      class="flex items-center gap-2 text-xs text-zinc-600 dark:text-white/55"
    >
      {#if note}
        <span>Edited {formatNoteDate(note.updatedAt ?? note.createdAt)}</span>
        {#if isDirty}
          <span
            class="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300"
          >
            Unsaved
          </span>
        {/if}
      {:else}
        <span class="font-medium text-zinc-800 dark:text-white/80">
          New note
        </span>
      {/if}
    </div>

    <div class="flex items-center gap-1">
      {#if isConfirmingDelete && note}
        <div class="flex items-center gap-1.5 text-xs">
          <span class="text-zinc-600 dark:text-white/70">Delete?</span>
          <button
            type="button"
            onclick={handleConfirmDelete}
            class="cursor-pointer rounded-md bg-red-500/85 px-2 py-0.5 font-medium text-white transition-colors hover:bg-red-500"
          >
            Confirm
          </button>
          <button
            type="button"
            onclick={() => (isConfirmingDelete = false)}
            class="cursor-pointer rounded-md px-2 py-0.5 text-zinc-700 transition-colors hover:bg-black/10 dark:text-white/75 dark:hover:bg-white/10"
          >
            Cancel
          </button>
        </div>
      {:else}
        <IconButton
          icon={isCopied ? mdiCheck : mdiContentCopy}
          size={17}
          disabled={!hasContent}
          onclick={handleCopy}
          title={isCopied ? 'Copied!' : 'Copy note'}
          aria-label={isCopied ? 'Copied' : 'Copy note'}
          class={[
            'rounded-md p-1 transition-colors',
            isCopied
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-600 hover:bg-black/10 hover:text-zinc-900 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white',
          ]}
        />
        {#if note && onDeleteNote}
          <IconButton
            icon={mdiTrashCanOutline}
            size={17}
            onclick={() => (isConfirmingDelete = true)}
            title="Delete note"
            aria-label="Delete note"
            class="rounded-md p-1 text-zinc-600 transition-colors hover:bg-red-500/15 hover:text-red-600 dark:text-white/65 dark:hover:bg-red-500/20 dark:hover:text-red-400"
          />
        {/if}
      {/if}
    </div>
  </div>

  <!-- Editor Surface -->
  <div class="flex min-h-0 flex-1 flex-col gap-2 px-4 py-3">
    <input
      type="text"
      bind:value={inputTitle}
      onkeydown={handleKeydown}
      placeholder="Note title..."
      aria-label="Note title"
      class="w-full bg-transparent text-base font-semibold text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden dark:text-white dark:placeholder:text-white/35"
    />
    <textarea
      bind:value={inputText}
      onkeydown={handleKeydown}
      placeholder="Write your thoughts here..."
      aria-label="Note content"
      class="scrollbar min-h-0 flex-1 resize-none bg-transparent text-sm leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:outline-hidden dark:text-white/90 dark:placeholder:text-white/35"
    ></textarea>
  </div>

  <!-- Bottom Action Bar -->
  <div
    class="flex items-center justify-between gap-2 border-t border-black/10 px-4 py-2 dark:border-white/10"
  >
    <span class="text-[11px] text-zinc-500 dark:text-white/45">
      {wordCount}
      {wordCount === 1 ? 'word' : 'words'}
      <span class="mx-1 opacity-50">·</span>
      <kbd class="font-sans">Ctrl/⌘ + ↵</kbd> to save
    </span>

    <div class="flex items-center gap-2">
      {#if note && isDirty}
        <button
          type="button"
          onclick={handleDiscard}
          class="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-black/10 dark:text-white/75 dark:hover:bg-white/10"
        >
          Discard
        </button>
      {/if}
      <Button
        class="px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
        disabled={!canSave}
        onclick={handleSave}
      >
        {note ? 'Save changes' : 'Save note'}
      </Button>
    </div>
  </div>
</section>
