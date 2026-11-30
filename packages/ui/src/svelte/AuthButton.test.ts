import { flushSync, mount, unmount } from 'svelte'
import AuthButton from './AuthButton.svelte'

describe('AuthButton', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  it.each([
    ['google', 'Google', 'Google'],
    ['github', 'GitHub', 'GitHub'],
    ['spotify', 'Spotify', 'Spotify'],
    ['google-health', 'Google Health', 'Google Health'],
  ] as const)(
    'renders %s provider default label and brand icon',
    (provider, expectedLabel, expectedIconTitle) => {
      const component = mount(AuthButton, {
        target,
        props: { provider },
      })
      flushSync()

      const button = target.querySelector('button')
      expect(button).not.toBeNull()
      expect(button?.textContent).toContain(expectedLabel)
      expect(button?.querySelector('svg title')?.textContent).toBe(
        expectedIconTitle
      )
      expect(button?.disabled).toBe(false)

      unmount(component)
    }
  )

  it('renders custom label when provided', () => {
    const component = mount(AuthButton, {
      target,
      props: { provider: 'google', label: 'Sign in with Google' },
    })
    flushSync()

    const button = target.querySelector('button')
    expect(button?.textContent).toContain('Sign in with Google')

    unmount(component)
  })

  it('forwards disabled attribute to the underlying button', () => {
    const component = mount(AuthButton, {
      target,
      props: { provider: 'spotify', label: 'Connecting...', disabled: true },
    })
    flushSync()

    const button = target.querySelector('button')
    expect(button?.textContent).toContain('Connecting...')
    expect(button?.disabled).toBe(true)

    unmount(component)
  })

  it('invokes onclick handler when clicked', () => {
    const onclick = vi.fn()
    const component = mount(AuthButton, {
      target,
      props: { provider: 'github', onclick },
    })
    flushSync()

    target.querySelector('button')?.click()
    expect(onclick).toHaveBeenCalledTimes(1)

    unmount(component)
  })
})
