import { formatDate } from '@melledijkstra/toolbox'
import type { Note } from '@/db/notes'

export function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value)
}

export function sortNotesByUpdated(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    const timeA = toDate(a.updatedAt ?? a.createdAt).getTime()
    const timeB = toDate(b.updatedAt ?? b.createdAt).getTime()
    return timeB - timeA
  })
}

export function filterNotes(notes: Note[], query: string): Note[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return notes
  }
  return notes.filter(
    (note) =>
      note.title.toLowerCase().includes(normalized) ||
      note.text.toLowerCase().includes(normalized)
  )
}

export function formatNoteDate(
  value: Date | string,
  now: Date = new Date()
): string {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  )
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  )
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / (1000 * 60 * 60 * 24)
  )

  if (diffDays === 0) {
    return 'Today'
  }
  if (diffDays === 1) {
    return 'Yesterday'
  }

  return formatDate(date)
}

export function getNoteDisplayTitle(
  note: Pick<Note, 'title' | 'text'>
): string {
  const trimmedTitle = note.title.trim()
  if (trimmedTitle) {
    return trimmedTitle
  }
  const firstLine = note.text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0)
  return firstLine || 'Untitled note'
}

export function getNotePreview(note: Pick<Note, 'title' | 'text'>): string {
  const lines = note.text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    return 'No additional text'
  }

  // If the title was empty, the first line is already shown as the display title
  if (!note.title.trim()) {
    return lines[1] ?? 'No additional text'
  }

  return lines[0]
}

export function getWordCount(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) {
    return 0
  }
  return trimmed.split(/\s+/).length
}
