import type { Device } from '@melledijkstra/api'

export type TabLockStatus = 'pending' | 'acquired' | 'held-by-other'

type SpotifyState = {
  token?: string
  devices: Device[] // List of available devices
  deviceId?: string // Device ID of Web SDK Player
  isPanelOpen: boolean
  tabLockStatus: TabLockStatus
}

export const spotifyState = $state<SpotifyState>({
  devices: [],
  isPanelOpen: false,
  tabLockStatus: 'pending',
})
