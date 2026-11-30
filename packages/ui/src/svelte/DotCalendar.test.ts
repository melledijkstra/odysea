import { flushSync, mount, unmount } from 'svelte'
import DotCalendar from './DotCalendar.svelte'

describe('DotCalendar', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  it('renders the default 53x7 grid of dots', () => {
    const component = mount(DotCalendar, { target })
    flushSync()

    const dots = target.querySelectorAll('[data-dot]')
    expect(dots).toHaveLength(53 * 7)

    unmount(component)
  })

  it('renders custom weeks, days, and activity level classes', () => {
    const data = [0, 1, 2, 3, 4, 99]
    const component = mount(DotCalendar, {
      target,
      props: { weeks: 2, days: 3, data },
    })
    flushSync()

    const dots = Array.from(target.querySelectorAll('[data-dot]'))
    expect(dots).toHaveLength(6)
    expect(dots[0]?.getAttribute('class')).toContain('bg-gray-200')
    expect(dots[1]?.getAttribute('class')).toContain('bg-green-100')
    expect(dots[2]?.getAttribute('class')).toContain('bg-green-300')
    expect(dots[3]?.getAttribute('class')).toContain('bg-green-500')
    expect(dots[4]?.getAttribute('class')).toContain('bg-green-700')
    // Out-of-bounds level clamps to max color class
    expect(dots[5]?.getAttribute('class')).toContain('bg-green-700')

    unmount(component)
  })
})
