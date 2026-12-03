<script lang="ts">
  import { notes } from '@/stores/notes.svelte'
  import NotesPanelContent from './NotesPanelContent.svelte'
  import { PopPanel } from '@melledijkstra/ui/svelte'
  import type { Note } from '@/db/notes'
  import type { Insertable } from '@melledijkstra/storage'

  async function onCreateNote(note: Insertable<Note>): Promise<Note> {
    return await notes.add(note)
  }

  async function onUpdateNote(note: Note): Promise<void> {
    await notes.update({
      ...note,
      updatedAt: new Date(),
    })
  }

  async function onDeleteNote(id: number): Promise<void> {
    await notes.remove(id)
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
