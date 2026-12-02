<script lang="ts">
  import { notes } from '@/stores/notes.svelte'
  import NotesPanelContent from './NotesPanelContent.svelte'
  import { PopPanel } from '@melledijkstra/ui/svelte'
  import type { Note } from '@/db/notes'
  import { NotesController } from './NotesController'
  import type { Insertable } from '@melledijkstra/storage'

  const controller = new NotesController(notes)

  async function onCreateNote(note: Insertable<Note>): Promise<Note> {
    return await controller.addNote(note)
  }

  async function onUpdateNote(note: Note): Promise<void> {
    await controller.updateNote(note)
  }

  async function onDeleteNote(id: number): Promise<void> {
    await controller.deleteNote(id)
  }
</script>

<PopPanel panelProps={{ size: 'large', nopadding: true }}>
  <NotesPanelContent
    notes={notes.items}
    {onCreateNote}
    {onUpdateNote}
    {onDeleteNote}
  />
</PopPanel>
