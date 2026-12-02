import { isEditableTarget, matchesShortcut } from './web.ts'

describe('isEditableTarget', () => {
  it('returns true for input, textarea, and select elements', () => {
    expect(isEditableTarget(document.createElement('input'))).toBe(true)
    expect(isEditableTarget(document.createElement('textarea'))).toBe(true)
    expect(isEditableTarget(document.createElement('select'))).toBe(true)
  })

  it('returns true for contenteditable elements', () => {
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', 'true')
    expect(isEditableTarget(editable)).toBe(true)
  })

  it('returns false for non-editable elements and non-HTMLElement targets', () => {
    expect(isEditableTarget(document.createElement('div'))).toBe(false)
    expect(isEditableTarget(document.createElement('button'))).toBe(false)
    expect(isEditableTarget(null)).toBe(false)
    expect(isEditableTarget(window)).toBe(false)
  })
})

describe('matchesShortcut', () => {
  it('matches plain key case-insensitively without modifiers', () => {
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: '/' }), '/', false)
    ).toBe(true)
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: 'K' }), 'k', false)
    ).toBe(true)
    expect(
      matchesShortcut(
        new KeyboardEvent('keydown', { key: 'k', metaKey: true }),
        'k',
        false
      )
    ).toBe(false)
    expect(
      matchesShortcut(
        new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }),
        'k',
        false
      )
    ).toBe(false)
  })

  it('requires metaKey or ctrlKey when shortcutMeta is true', () => {
    expect(
      matchesShortcut(
        new KeyboardEvent('keydown', { key: 'k', metaKey: true }),
        'k',
        true
      )
    ).toBe(true)
    expect(
      matchesShortcut(
        new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }),
        'k',
        true
      )
    ).toBe(true)
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: 'k' }), 'k', true)
    ).toBe(false)
  })

  it('returns false when altKey is pressed or event is defaultPrevented', () => {
    expect(
      matchesShortcut(
        new KeyboardEvent('keydown', { key: 'k', altKey: true, metaKey: true }),
        'k',
        true
      )
    ).toBe(false)

    const prevented = new KeyboardEvent('keydown', {
      key: '/',
      cancelable: true,
    })
    prevented.preventDefault()
    expect(matchesShortcut(prevented, '/', false)).toBe(false)
  })
})
