<script lang="ts">
  import { Icon, IconButton, ScrollArea } from '@melledijkstra/ui/svelte'
  import type { Note } from '@/db/notes'
  import { mdiClose, mdiMagnify, mdiNoteTextOutline, mdiPlus } from '@mdi/js'
  import { formatNoteDate, getNoteDisplayTitle, getNotePreview } from './utils'

  export type NotesListProps = {
    notes: Note[]
    totalCount: number
    selectedNoteId: number | null
    searchQuery: string
    onSearchChange: (query: string) => void
    onSelectNote: (note: Note | null) => void
  }

  const {
    notes,
    totalCount,
    selectedNoteId,
    searchQuery,
    onSearchChange,
    onSelectNote,
  }: NotesListProps = $props()
</script>

<aside
  class="flex h-full w-56 shrink-0 flex-col border-r border-black/10 bg-black/[0.03] dark:border-white/10 dark:bg-white/[0.03]"
>
  <!-- Sidebar Header -->
  <div
    class="flex items-center justify-between border-b border-black/10 px-3 py-2.5 dark:border-white/10"
  >
    <div class="flex items-center gap-1.5">
      <h2
        class="text-sm font-semibold tracking-tight text-zinc-900 dark:text-white"
      >
        Notes
      </h2>
      {#if totalCount > 0}
        <span
          class="rounded-full bg-black/10 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-white/15 dark:text-white/80"
        >
          {totalCount}
        </span>
      {/if}
    </div>
    <IconButton
      icon={mdiPlus}
      size={18}
      onclick={() => onSelectNote(null)}
      title="Create new note"
      aria-label="Create new note"
      class={[
        'rounded-md p-1 transition-colors',
        selectedNoteId === null
          ? 'bg-primary text-white hover:bg-primary/90'
          : 'text-zinc-700 hover:bg-black/10 dark:text-white/80 dark:hover:bg-white/15',
      ]}
    />
  </div>

  <!-- Search Input -->
  {#if totalCount > 0}
    <div class="px-2.5 pt-2 pb-1">
      <div
        class="flex items-center gap-1.5 rounded-lg border border-black/10 bg-white/40 px-2 py-1 focus-within:border-primary/70 focus-within:ring-1 focus-within:ring-primary/40 dark:border-white/10 dark:bg-white/5"
      >
        <Icon
          path={mdiMagnify}
          size={15}
          class="shrink-0 text-zinc-500 dark:text-white/50"
        />
        <input
          type="text"
          value={searchQuery}
          oninput={(e) => onSearchChange(e.currentTarget.value)}
          placeholder="Search notes..."
          aria-label="Search notes"
          class="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-hidden dark:text-white dark:placeholder:text-white/40"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => onSearchChange('')}
            title="Clear search"
            aria-label="Clear search"
            class="cursor-pointer rounded text-zinc-500 hover:text-zinc-800 dark:text-white/50 dark:hover:text-white"
          >
            <Icon path={mdiClose} size={14} />
          </button>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Notes List -->
  <div class="min-h-0 flex-1">
    {#if totalCount === 0}
      <div
        class="flex h-full flex-col items-center justify-center gap-2 px-4 text-center"
      >
        <Icon
          path={mdiNoteTextOutline}
          size={28}
          class="text-zinc-400 dark:text-white/30"
        />
        <p class="text-xs font-medium text-zinc-700 dark:text-white/70">
          No notes yet
        </p>
        <p class="text-[11px] text-zinc-500 dark:text-white/45">
          Write your first note on the right.
        </p>
      </div>
    {:else if notes.length === 0}
      <div
        class="flex h-full flex-col items-center justify-center gap-2 px-4 text-center"
      >
        <p class="text-xs text-zinc-600 dark:text-white/60">
          No matching notes
        </p>
        <button
          type="button"
          onclick={() => onSearchChange('')}
          class="cursor-pointer text-xs font-medium text-primary hover:underline"
        >
          Clear search
        </button>
      </div>
    {:else}
      <ScrollArea
        class="h-full"
        scrollbarClasses="bg-transparent"
        orientation="vertical"
      >
        <ul class="flex flex-col gap-1 p-2" role="listbox" aria-label="Notes">
          {#each notes as note (note.id)}
            {@const isSelected = note.id === selectedNoteId}
            {@const displayTitle = getNoteDisplayTitle(note)}
            {@const preview = getNotePreview(note)}
            <li>
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                onclick={() => onSelectNote(note)}
                class={[
                  'group flex w-full cursor-pointer flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden',
                  isSelected
                    ? 'bg-primary/15 text-zinc-950 ring-1 ring-primary/35 dark:bg-primary/25 dark:text-white dark:ring-primary/50'
                    : 'text-zinc-800 hover:bg-black/8 dark:text-white/85 dark:hover:bg-white/10',
                ]}
              >
                <div class="flex items-baseline justify-between gap-2">
                  <span
                    class={[
                      'truncate text-xs font-semibold',
                      !note.title.trim() && 'italic opacity-80',
                    ]}
                  >
                    {displayTitle}
                  </span>
                  <span
                    class="shrink-0 text-[10px] text-zinc-500 dark:text-white/45"
                  >
                    {formatNoteDate(note.updatedAt ?? note.createdAt)}
                  </span>
                </div>
                <p
                  class="line-clamp-1 text-[11px] text-zinc-600 dark:text-white/55"
                >
                  {preview}
                </p>
              </button>
            </li>
          {/each}
        </ul>
      </ScrollArea>
    {/if}
  </div>
</aside>
