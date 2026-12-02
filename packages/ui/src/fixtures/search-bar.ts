import type { SearchBarItem } from '../svelte/search-bar.ts'

export type DummyTrackItem = {
  id: string
  title: string
  artist: string
  album: string
  duration: string
}

export const searchItemsFixture: SearchBarItem[] = [
  {
    id: 'item-1',
    label: 'Northern Lights',
    description: 'Ambient playlist',
  },
  {
    id: 'item-2',
    label: 'Morning Focus',
    description: 'Instrumental beats',
  },
  {
    id: 'item-3',
    label: 'Evening Breeze',
    description: 'Acoustic session',
  },
]

export const dummyTracksFixture: DummyTrackItem[] = [
  {
    id: 'track-1',
    title: 'Solar Echoes',
    artist: 'The Placeholder Band',
    album: 'Sample Horizons',
    duration: '3:42',
  },
  {
    id: 'track-2',
    title: 'Midnight Drift',
    artist: 'Example Trio',
    album: 'Demo Sessions',
    duration: '4:15',
  },
  {
    id: 'track-3',
    title: 'Quiet Harbor',
    artist: 'Dummy Quartet',
    album: 'Test Anthology',
    duration: '2:58',
  },
]
