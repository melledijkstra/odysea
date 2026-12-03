import type { Note } from '@/db/notes'
import type { DbStore } from '@/stores/databaseStore.svelte'
import type { Insertable } from '@melledijkstra/storage'

export class NotesController {
  constructor(protected store: DbStore<Note>) {}

  async addNote(note: Insertable<Note>): Promise<Note> {
    return await this.store.add(note)
  }

  async updateNote(note: Note): Promise<Note> {
    const updated: Note = {
      ...note,
      updatedAt: new Date(),
    }
    await this.store.update(updated)
    return updated
  }

  async deleteNote(id: number): Promise<void> {
    await this.store.remove(id)
  }
}
