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
    ['google', 'Sign in with Google', 'Google'],
    ['github', 'Sign in with GitHub', 'GitHub'],
    ['spotify', 'Sign in with Spotify', 'Spotify'],
    ['google-health', 'Sign in with Google Health', 'Google Health'],
  ] as const)(
    'renders %s provider label and brand icon',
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

  it('shows Revoke Connection when authenticated', () => {
    const component = mount(AuthButton, {
      target,
      props: { provider: 'google', authenticated: true },
    })
    flushSync()

    const button = target.querySelector('button')
    expect(button?.textContent).toContain('Revoke Connection')

    unmount(component)
  })

  it('shows Connecting... and disables the button when isLoading is true', () => {
    const component = mount(AuthButton, {
      target,
      props: { provider: 'spotify', isLoading: true },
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
