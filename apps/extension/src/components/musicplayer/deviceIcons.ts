import type { Device } from '@melledijkstra/api'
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

/**
 * Maps a Spotify device type string (case-insensitively) to an MDI icon path.
 */
export function getDeviceIconPath(type: Device['type']): string {
  switch (type.toLowerCase()) {
    case 'computer':
      return mdiMonitor
    case 'smartphone':
      return mdiCellphone
    case 'speaker':
    case 'avr':
    case 'stb':
    case 'audiodongle':
      return mdiSpeaker
    case 'tv':
      return mdiTelevision
    case 'tablet':
      return mdiTablet
    case 'castvideo':
    case 'castaudio':
      return mdiCast
    case 'gameconsole':
      return mdiGamepadVariant
    case 'automobile':
      return mdiCar
    default:
      return mdiSpeaker
  }
}
