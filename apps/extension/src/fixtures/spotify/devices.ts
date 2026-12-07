import type { Device } from '@melledijkstra/api'

export const devices: Device[] = [
  {
    id: 'device-smartphone-1',
    is_active: true,
    is_private_session: false,
    is_restricted: false,
    name: 'Test Smartphone',
    type: 'Smartphone',
    volume_percent: 70,
    supports_volume: false,
  },
  {
    id: 'device-computer-1',
    is_active: false,
    is_private_session: false,
    is_restricted: false,
    name: 'Web Player (Spotify)',
    type: 'Computer',
    volume_percent: 34,
    supports_volume: true,
  },
  {
    id: 'device-speaker-1',
    is_active: false,
    is_private_session: true,
    is_restricted: false,
    name: 'Lounge Speaker',
    type: 'Speaker',
    volume_percent: 70,
    supports_volume: true,
  },
]

export const restrictedDevice: Device = {
  id: 'device-tv-restricted',
  is_active: false,
  is_private_session: false,
  is_restricted: true,
  name: 'Living Room TV',
  type: 'TV',
  volume_percent: 50,
  supports_volume: false,
}

export const devicesWithRestricted: Device[] = [...devices, restrictedDevice]

export const singleActiveDevice: Device[] = [devices[0]]
