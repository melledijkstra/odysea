import { flushSync, mount, unmount } from 'svelte'
import {
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiInformationOutline,
  mdiWifiOff,
} from '@mdi/js'
import Notification from './Notification.svelte'

describe('Notification', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  it('renders message, optional title, and role="alert"', () => {
    const component = mount(Notification, {
      target,
      props: {
        type: 'info',
        title: 'Heads up',
        message: 'Something happened',
      },
    })
    flushSync()

    const alert = target.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toContain('Heads up')
    expect(alert?.textContent).toContain('Something happened')

    unmount(component)
  })

  it.each([
    ['info', mdiInformationOutline],
    ['success', mdiCheckCircleOutline],
    ['error', mdiCloseCircleOutline],
  ] as const)('uses default icon for %s type', (type, expectedPath) => {
    const component = mount(Notification, {
      target,
      props: { type, message: 'Test message' },
    })
    flushSync()

    const iconPath = target.querySelector('svg path')?.getAttribute('d')
    expect(iconPath).toBe(expectedPath)

    unmount(component)
  })

  it('uses custom icon when provided', () => {
    const component = mount(Notification, {
      target,
      props: {
        type: 'error',
        message: 'Offline',
        icon: mdiWifiOff,
      },
    })
    flushSync()

    const iconPath = target.querySelector('svg path')?.getAttribute('d')
    expect(iconPath).toBe(mdiWifiOff)

    unmount(component)
  })

  it('calls onDismiss when the dismiss button is clicked', () => {
    const onDismiss = vi.fn()
    const component = mount(Notification, {
      target,
      props: {
        type: 'success',
        message: 'Saved',
        onDismiss,
      },
    })
    flushSync()

    const dismissButton = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Dismiss notification"]'
    )
    expect(dismissButton).not.toBeNull()
    dismissButton?.click()
    expect(onDismiss).toHaveBeenCalledTimes(1)

    unmount(component)
  })

  it('renders progress indicator with duration when duration is set', () => {
    const component = mount(Notification, {
      target,
      props: {
        type: 'info',
        message: 'Auto-dismissing',
        duration: 4000,
      },
    })
    flushSync()

    const hr = target.querySelector('hr')
    expect(hr).not.toBeNull()
    expect(hr?.getAttribute('style')).toContain('--progress-duration: 4000ms')
    expect(hr?.getAttribute('class')).toContain('animate-progress')

    unmount(component)
  })

  it('omits progress indicator when duration is not set', () => {
    const component = mount(Notification, {
      target,
      props: {
        type: 'info',
        message: 'Persistent',
      },
    })
    flushSync()

    expect(target.querySelector('hr')).toBeNull()

    unmount(component)
  })
})
