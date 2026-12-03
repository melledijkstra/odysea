import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as db from '@/db'
import { IndexedDBRepository } from './repository'
import { SAMPLE_NOTES } from '@/fixtures/notes'

vi.mock('@/db', () => ({
  getAllItems: vi.fn(),
  storeInDB: vi.fn(),
  updateInDB: vi.fn(),
  deleteInDB: vi.fn(),
  clearDB: vi.fn(),
}))

describe('IndexedDBRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('delegates getAll to getAllItems for the configured store', async () => {
    vi.mocked(db.getAllItems).mockResolvedValue(SAMPLE_NOTES)
    const repo = new IndexedDBRepository('notes', { timestamps: true })

    const result = await repo.getAll()

    expect(db.getAllItems).toHaveBeenCalledWith('notes')
    expect(result).toEqual(SAMPLE_NOTES)
  })

  it('populates createdAt and updatedAt when timestamps option is enabled on add', async () => {
    vi.mocked(db.storeInDB).mockResolvedValue(42)
    const repo = new IndexedDBRepository('notes', { timestamps: true })

    const created = await repo.add({ title: 'Test', text: 'Body' })

    expect(created.id).toBe(42)
    expect(created.createdAt).toBeInstanceOf(Date)
    expect(created.updatedAt).toBeInstanceOf(Date)
    expect(db.storeInDB).toHaveBeenCalledWith('notes', created)
  })

  it('updates updatedAt when timestamps option is enabled on update', async () => {
    const repo = new IndexedDBRepository('notes', { timestamps: true })
    const original = SAMPLE_NOTES[0]

    await repo.update(original)

    expect(db.updateInDB).toHaveBeenCalledWith(
      'notes',
      expect.objectContaining({
        id: original.id,
        title: original.title,
        updatedAt: expect.any(Date),
      })
    )
  })

  it('does not add timestamps when timestamps option is disabled', async () => {
    vi.mocked(db.storeInDB).mockResolvedValue(7)
    const repo = new IndexedDBRepository('focus')
    const start = new Date('2025-01-01T10:00:00Z')
    const end = new Date('2025-01-01T10:25:00Z')

    const created = await repo.add({
      startDateTime: start,
      endDateTime: end,
      totalDuration: 25,
    })

    expect(created.id).toBe(7)
    expect('createdAt' in created).toBe(false)
    expect('updatedAt' in created).toBe(false)
  })

  it('deletes and clears store entries', async () => {
    const repo = new IndexedDBRepository('notes')

    await repo.delete(3)
    expect(db.deleteInDB).toHaveBeenCalledWith('notes', 3)

    await repo.clear()
    expect(db.clearDB).toHaveBeenCalledWith('notes')
  })

  it('clears and writes all items on replaceAll', async () => {
    const repo = new IndexedDBRepository('notes')

    await repo.replaceAll(SAMPLE_NOTES)

    expect(db.clearDB).toHaveBeenCalledWith('notes')
    expect(db.updateInDB).toHaveBeenCalledTimes(SAMPLE_NOTES.length)
    for (const note of SAMPLE_NOTES) {
      expect(db.updateInDB).toHaveBeenCalledWith('notes', note)
    }
  })
})
