import { flushSync, mount, unmount } from 'svelte'
import { accordionItemsFixture as items } from '../fixtures/accordion.ts'
import Accordion from './Accordion.svelte'

describe('Accordion', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  it('renders items and opens a single item on trigger click', () => {
    const component = mount(Accordion, {
      target,
      props: { type: 'single', items },
    })
    flushSync()

    const triggers = target.querySelectorAll('button')
    expect(triggers).toHaveLength(3)
    expect(triggers[0]?.textContent).toContain('First Item')
    expect(triggers[2]?.disabled).toBe(true)

    triggers[0]?.click()
    flushSync()

    expect(target.textContent).toContain('First content')

    unmount(component)
  })

  it('supports multiple open items', () => {
    const component = mount(Accordion, {
      target,
      props: { type: 'multiple', items, value: ['first', 'second'] },
    })
    flushSync()

    expect(target.textContent).toContain('First content')
    expect(target.textContent).toContain('Second content')

    unmount(component)
  })
})
