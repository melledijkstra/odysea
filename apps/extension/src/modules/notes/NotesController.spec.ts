import { describe, expect, it, vi } from 'vitest'
import type { Note } from '@/db/notes'
import type { DbStore } from '@/stores/databaseStore.svelte'
import { SAMPLE_NOTES } from '@/fixtures/notes'
import { NotesController } from './NotesController'

function createMockStore() {
  return {
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  } as unknown as DbStore<Note> & {
    add: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
    remove: ReturnType<typeof vi.fn>
  }
}

describe('NotesController', () => {
  it('adds a note and returns the created record', async () => {
    const store = createMockStore()
    const created = SAMPLE_NOTES[0]
    store.add.mockResolvedValue(created)

    const controller = new NotesController(store)
    const result = await controller.addNote({
      title: created.title,
      text: created.text,
    })

    expect(store.add).toHaveBeenCalledWith({
      title: created.title,
      text: created.text,
    })
    expect(result).toEqual(created)
  })

  it('updates a note with a refreshed updatedAt timestamp', async () => {
    const store = createMockStore()
    store.update.mockResolvedValue(undefined)

    const original = SAMPLE_NOTES[1]
    const controller = new NotesController(store)
    const updated = await controller.updateNote({
      ...original,
      title: 'Updated grocery list',
    })

    expect(store.update).toHaveBeenCalledTimes(1)
    expect(updated.title).toBe('Updated grocery list')
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      original.updatedAt.getTime()
    )
  })

  it('deletes a note by id', async () => {
    const store = createMockStore()
    store.remove.mockResolvedValue(undefined)

    const controller = new NotesController(store)
    await controller.deleteNote(SAMPLE_NOTES[2].id)

    expect(store.remove).toHaveBeenCalledWith(SAMPLE_NOTES[2].id)
  })
})
