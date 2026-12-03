<script lang="ts">
  import type { Note } from '@/db/notes'
  import type { Insertable } from '@melledijkstra/storage'
  import NotesForm from './NotesForm.svelte'
  import NotesList from './NotesList.svelte'
  import { filterNotes, sortNotesByUpdated } from './utils'

  export type NotesPanelContentProps = {
    notes: Note[]
    onCreateNote: (note: Insertable<Note>) => Promise<Note | void> | Note | void
    onUpdateNote?: (note: Note) => Promise<void> | void
    onDeleteNote?: (id: number) => Promise<void> | void
  }

  const {
    notes,
    onCreateNote,
    onUpdateNote,
    onDeleteNote,
  }: NotesPanelContentProps = $props()

  let selectedNoteId = $state<number | null>(null)
  let searchQuery = $state('')

  const sortedNotes = $derived(sortNotesByUpdated(notes))
  const filteredNotes = $derived(filterNotes(sortedNotes, searchQuery))
  const selectedNote = $derived(
    selectedNoteId !== null
      ? (notes.find((n) => n.id === selectedNoteId) ?? null)
      : null
  )

  async function handleCreateNote(draft: Insertable<Note>) {
    const created = await onCreateNote(draft)
    if (created) {
      searchQuery = ''
      selectedNoteId = created.id
    }
  }

  async function handleDeleteNote(id: number) {
    const currentIndex = filteredNotes.findIndex((n) => n.id === id)
    const remaining = filteredNotes.filter((n) => n.id !== id)
    const nextNote =
      remaining[Math.min(currentIndex, remaining.length - 1)] ?? null

    await onDeleteNote?.(id)
    selectedNoteId = nextNote?.id ?? null
  }
</script>

<div class="flex h-full min-h-0 flex-row overflow-hidden">
  <NotesList
    notes={filteredNotes}
    totalCount={notes.length}
    selectedNoteId={selectedNote?.id ?? null}
    {searchQuery}
    onSearchChange={(query) => (searchQuery = query)}
    onSelectNote={(note) => (selectedNoteId = note?.id ?? null)}
  />
  <NotesForm
    note={selectedNote}
    onCreateNote={handleCreateNote}
    {onUpdateNote}
    onDeleteNote={onDeleteNote ? handleDeleteNote : undefined}
  />
</div>
