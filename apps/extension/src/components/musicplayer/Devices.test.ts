import { flushSync, mount, unmount } from 'svelte'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  mdiCar,
  mdiCast,
  mdiCellphone,
  mdiGamepadVariant,
  mdiMonitor,
  mdiSpeaker,
  mdiTablet,
  mdiTelevision,
} from '@mdi/js'
import {
  devices,
  devicesWithRestricted,
  restrictedDevice,
  singleActiveDevice,
} from '@/fixtures/spotify/devices'
import { getDeviceIconPath } from './deviceIcons'
import Devices from './Devices.svelte'

describe('getDeviceIconPath', () => {
  it.each([
    ['Computer', mdiMonitor],
    ['computer', mdiMonitor],
    ['Smartphone', mdiCellphone],
    ['smartphone', mdiCellphone],
    ['Speaker', mdiSpeaker],
    ['speaker', mdiSpeaker],
    ['TV', mdiTelevision],
    ['tv', mdiTelevision],
    ['Tablet', mdiTablet],
    ['CastVideo', mdiCast],
    ['CastAudio', mdiCast],
    ['GameConsole', mdiGamepadVariant],
    ['Automobile', mdiCar],
    ['AVR', mdiSpeaker],
    ['UnknownDeviceType', mdiSpeaker],
  ])('maps Spotify device type %s to expected icon path', (type, expected) => {
    expect(getDeviceIconPath(type)).toBe(expected)
  })
})

describe('Devices', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    class MockResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)

    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function openDropdown() {
    const trigger = target.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="menu"]'
    )
    expect(trigger).not.toBeNull()
    trigger?.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerType: 'mouse',
      })
    )
    flushSync()
  }

  describe('active device bar highlight', () => {
    it('does NOT highlight green when both playerDeviceId and activeDevice are undefined', () => {
      const inactiveDevices = devices.map((d) => ({ ...d, is_active: false }))
      const component = mount(Devices, {
        target,
        props: {
          devices: inactiveDevices,
          playerDeviceId: undefined,
          onActivate: vi.fn(),
        },
      })
      flushSync()

      const bar = target.firstElementChild
      expect(bar?.className).not.toContain('bg-green-700')
      expect(target.textContent).toContain('Select Device')

      unmount(component)
    })

    it('highlights green only when playerDeviceId matches the active device id', () => {
      const component = mount(Devices, {
        target,
        props: {
          devices,
          playerDeviceId: devices[0].id,
          onActivate: vi.fn(),
        },
      })
      flushSync()

      const bar = target.firstElementChild
      expect(bar?.className).toContain('bg-green-700')
      expect(target.textContent).toContain(devices[0].name)

      unmount(component)
    })

    it('does NOT highlight green when playerDeviceId differs from active device id', () => {
      const component = mount(Devices, {
        target,
        props: {
          devices,
          playerDeviceId: devices[1].id,
          onActivate: vi.fn(),
        },
      })
      flushSync()

      const bar = target.firstElementChild
      expect(bar?.className).not.toContain('bg-green-700')

      unmount(component)
    })
  })

  describe('dropdown states and interactions', () => {
    it('renders empty state message when 0 devices exist', () => {
      const onOpenChange = vi.fn()
      const component = mount(Devices, {
        target,
        props: {
          devices: [],
          onActivate: vi.fn(),
          onRefresh: vi.fn(),
          onOpenChange,
        },
      })
      flushSync()

      openDropdown()

      expect(onOpenChange).toHaveBeenCalledWith(true)
      expect(document.body.textContent).toContain(
        'No devices found — open Spotify on a device'
      )

      unmount(component)
    })

    it('renders loading message when 0 devices exist and isLoading is true', () => {
      const component = mount(Devices, {
        target,
        props: {
          devices: [],
          isLoading: true,
          onActivate: vi.fn(),
          onRefresh: vi.fn(),
        },
      })
      flushSync()

      openDropdown()

      expect(document.body.textContent).toContain('Searching for devices...')

      unmount(component)
    })

    it('renders active device row and "No other devices available" when only 1 active device exists', () => {
      const component = mount(Devices, {
        target,
        props: {
          devices: singleActiveDevice,
          playerDeviceId: singleActiveDevice[0].id,
          onActivate: vi.fn(),
          onRefresh: vi.fn(),
        },
      })
      flushSync()

      openDropdown()

      const activeRow = document.body.querySelector(
        '[data-testid="active-device-row"]'
      )
      expect(activeRow?.textContent).toContain(singleActiveDevice[0].name)
      expect(activeRow?.textContent).toContain('Active')
      expect(document.body.textContent).toContain('No other devices available')

      unmount(component)
    })

    it('marks restricted devices as disabled and prevents activating them', () => {
      const onActivate = vi.fn()
      const component = mount(Devices, {
        target,
        props: {
          devices: devicesWithRestricted,
          playerDeviceId: devices[1].id,
          onActivate,
          onRefresh: vi.fn(),
        },
      })
      flushSync()

      openDropdown()

      const menuItems = Array.from(
        document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')
      )
      const restrictedItem = menuItems.find((el) =>
        el.textContent?.includes(restrictedDevice.name)
      )
      expect(restrictedItem).toBeDefined()
      expect(restrictedItem?.getAttribute('aria-disabled')).toBe('true')
      expect(restrictedItem?.textContent).toContain('Restricted')

      restrictedItem?.click()
      flushSync()
      expect(onActivate).not.toHaveBeenCalled()

      unmount(component)
    })

    it('calls onRefresh when manual refresh button is clicked', () => {
      const onRefresh = vi.fn()
      const component = mount(Devices, {
        target,
        props: {
          devices,
          onActivate: vi.fn(),
          onRefresh,
        },
      })
      flushSync()

      openDropdown()

      const refreshButton = document.body.querySelector<HTMLButtonElement>(
        'button[aria-label="Refresh devices"]'
      )
      expect(refreshButton).not.toBeNull()
      refreshButton?.click()
      flushSync()

      expect(onRefresh).toHaveBeenCalledTimes(1)

      unmount(component)
    })

    it('renders pending indicator in trigger while transferring playback', () => {
      const component = mount(Devices, {
        target,
        props: {
          devices,
          transferringDeviceId: devices[1].id,
          onActivate: vi.fn(),
        },
      })
      flushSync()

      expect(target.textContent).toContain(`Switching to ${devices[1].name}...`)

      unmount(component)
    })
  })
})
