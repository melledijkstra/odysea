import type { Device } from '@melledijkstra/api'
import { TabLockStatus } from '@/utils/crossTabLock'

export { TabLockStatus }

type SpotifyState = {
  token?: string
  devices: Device[] // List of available devices
  deviceId?: string // Device ID of Web SDK Player
  isPanelOpen: boolean
  tabLockStatus: TabLockStatus
  isLoadingDevices: boolean
  transferringDeviceId: string | null
}

export const spotifyState = $state<SpotifyState>({
  devices: [],
  isPanelOpen: false,
  tabLockStatus: TabLockStatus.Pending,
  isLoadingDevices: false,
  transferringDeviceId: null,
})
