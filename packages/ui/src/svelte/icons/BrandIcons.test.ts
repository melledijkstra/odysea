import { flushSync, mount, unmount } from 'svelte'
import {
  IconGithub,
  IconGoogle,
  IconGoogleHealth,
  IconSpotify,
  IconUnsplash,
} from './index.ts'

describe('Brand SVG Icons', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  const icons = [
    { name: 'IconGithub', Component: IconGithub, title: 'GitHub' },
    { name: 'IconGoogle', Component: IconGoogle, title: 'Google' },
    {
      name: 'IconGoogleHealth',
      Component: IconGoogleHealth,
      title: 'Google Health',
    },
    { name: 'IconSpotify', Component: IconSpotify, title: 'Spotify' },
    { name: 'IconUnsplash', Component: IconUnsplash, title: 'Unsplash' },
  ] as const

  for (const { name, Component, title } of icons) {
    it(`renders ${name} as an accessible SVG and forwards size and class`, () => {
      const component = mount(Component, {
        target,
        props: { size: 32, class: 'custom-icon-class' },
      })
      flushSync()

      const svg = target.querySelector('svg')
      expect(svg).not.toBeNull()
      expect(svg?.getAttribute('width')).toBe('32')
      expect(svg?.getAttribute('height')).toBe('32')
      expect(svg?.getAttribute('class')).toContain('custom-icon-class')
      expect(svg?.querySelector('title')?.textContent).toBe(title)

      unmount(component)
    })
  }

  it('uses unique gradient and clipPath IDs across multiple IconGoogleHealth instances', () => {
    const first = mount(IconGoogleHealth, { target })
    const second = mount(IconGoogleHealth, { target })
    flushSync()

    const clipPaths = Array.from(target.querySelectorAll('clipPath'))
    const ids = clipPaths.map((el) => el.getAttribute('id'))
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(ids.length)

    unmount(first)
    unmount(second)
  })
})
