import { describe, expect, it } from 'vitest'
import { MANY_SAMPLE_NOTES, SAMPLE_NOTES } from '@/fixtures/notes'
import {
  filterNotes,
  formatNoteDate,
  getNoteDisplayTitle,
  getNotePreview,
  getWordCount,
  sortNotesByUpdated,
} from './utils'

describe('notes utils', () => {
  it('sorts notes by updatedAt descending without mutating input', () => {
    const reversed = [...SAMPLE_NOTES].reverse()
    const sorted = sortNotesByUpdated(reversed)

    expect(sorted.map((n) => n.id)).toEqual([1, 2, 3])
    expect(reversed.map((n) => n.id)).toEqual([3, 2, 1])
  })

  it('filters notes case-insensitively across title and text', () => {
    expect(filterNotes(SAMPLE_NOTES, '')).toHaveLength(3)
    expect(filterNotes(SAMPLE_NOTES, '   ')).toHaveLength(3)
    expect(filterNotes(SAMPLE_NOTES, 'GROCERY').map((n) => n.id)).toEqual([2])
    expect(filterNotes(SAMPLE_NOTES, 'sourdough').map((n) => n.id)).toEqual([2])
    expect(filterNotes(SAMPLE_NOTES, 'nonexistent')).toEqual([])
  })

  it('formats note dates as Today, Yesterday, or YYYY-MM-DD', () => {
    const now = new Date('2026-05-15T14:30:00.000Z')
    const today = new Date('2026-05-15T09:00:00.000Z')
    const yesterday = new Date('2026-05-14T20:00:00.000Z')
    const earlier = new Date('2026-05-10T12:00:00.000Z')

    expect(formatNoteDate(today, now)).toBe('Today')
    expect(formatNoteDate(yesterday, now)).toBe('Yesterday')
    expect(formatNoteDate(earlier, now)).toBe('2026-05-10')
    expect(formatNoteDate('2026-05-10T12:00:00.000Z', now)).toBe('2026-05-10')
    expect(formatNoteDate('invalid-date', now)).toBe('')
  })

  it('derives display titles with fallback to first line or Untitled note', () => {
    expect(getNoteDisplayTitle(SAMPLE_NOTES[0])).toBe('Weekly sprint ideas')
    expect(getNoteDisplayTitle(MANY_SAMPLE_NOTES[4])).toBe(
      'Quick untitled reminder to renew the domain before the end of the month.'
    )
    expect(getNoteDisplayTitle({ title: '  ', text: '   ' })).toBe(
      'Untitled note'
    )
  })

  it('derives note preview snippets cleanly', () => {
    expect(getNotePreview(SAMPLE_NOTES[1])).toBe(
      'Oat milk, sourdough bread, avocados, cherry tomatoes, coffee beans, dark chocolate.'
    )
    // Untitled note uses second line as preview since first line is the title
    expect(getNotePreview(MANY_SAMPLE_NOTES[4])).toBe('Check DNS records too.')
    expect(getNotePreview({ title: 'Empty body', text: '   ' })).toBe(
      'No additional text'
    )
  })

  it('counts words accurately', () => {
    expect(getWordCount('')).toBe(0)
    expect(getWordCount('   \n\t  ')).toBe(0)
    expect(getWordCount('Hello world')).toBe(2)
    expect(getWordCount('Line one\n\nLine two   three')).toBe(5)
  })
})
