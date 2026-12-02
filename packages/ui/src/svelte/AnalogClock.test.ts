import { flushSync, mount, unmount } from 'svelte'
import AnalogClock from './AnalogClock.svelte'

describe('AnalogClock', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
    vi.restoreAllMocks()
  })

  it('cancels the scheduled animation frame on unmount', () => {
    let nextId = 100
    const callbacks = new Map<number, FrameRequestCallback>()

    const rafSpy = vi
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        const id = ++nextId
        callbacks.set(id, cb)
        return id
      })

    const cafSpy = vi
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation((id) => {
        callbacks.delete(id)
      })

    const component = mount(AnalogClock, { target })
    flushSync()

    expect(rafSpy).toHaveBeenCalledTimes(1)
    const firstId = rafSpy.mock.results[0]?.value as number

    // Run one frame to ensure the loop schedules a subsequent frame and updates hands
    callbacks.get(firstId)?.(16)
    expect(rafSpy).toHaveBeenCalledTimes(2)

    const hourHand = target.querySelector('#hour')
    const minuteHand = target.querySelector('#minute')
    const secondHand = target.querySelector('#second')
    expect(hourHand?.getAttribute('transform')).toMatch(/^rotate\(/)
    expect(minuteHand?.getAttribute('transform')).toMatch(/^rotate\(/)
    expect(secondHand?.getAttribute('transform')).toMatch(/^rotate\(/)

    const latestId = rafSpy.mock.results[1]?.value as number
    unmount(component)

    expect(cafSpy).toHaveBeenCalledWith(latestId)
  })

  it('applies custom size and class props while defaulting to 300px', () => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1)
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})

    const defaultComponent = mount(AnalogClock, { target })
    flushSync()
    const defaultSvg = target.querySelector('svg#clock')
    expect(defaultSvg?.getAttribute('width')).toBe('300')
    expect(defaultSvg?.getAttribute('height')).toBe('300')
    unmount(defaultComponent)

    const customComponent = mount(AnalogClock, {
      target,
      props: { size: 220, class: 'drop-shadow-lg' },
    })
    flushSync()
    const customSvg = target.querySelector('svg#clock')
    expect(customSvg?.getAttribute('width')).toBe('220')
    expect(customSvg?.getAttribute('height')).toBe('220')
    expect(customSvg?.getAttribute('class')).toBe('drop-shadow-lg')
    unmount(customComponent)
  })
})
