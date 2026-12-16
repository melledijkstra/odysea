import { flushSync, mount, unmount } from 'svelte'
import { playlists } from '@/fixtures/musicplayer/playlists'
import { tracks } from '@/fixtures/musicplayer/tracks'
import { playbackState as defaultPlaybackState } from '@/fixtures/musicplayer/state'
import { devices } from '@/fixtures/spotify/devices'
import MusicPlayer, {
  type MusicPlayerProps,
} from '@/components/musicplayer/MusicPlayer.svelte'

export function createTestTarget(): HTMLDivElement {
  const target = document.createElement('div')
  document.body.appendChild(target)
  return target
}

export function mountMusicPlayer(
  target: HTMLElement,
  overrides: Partial<MusicPlayerProps> = {}
) {
  const props: MusicPlayerProps = {
    playback: { state: { ...defaultPlaybackState } },
    playlists: { items: playlists },
    tracks: { items: tracks },
    devices: { items: devices },
    ...overrides,
  }

  const component = mount(MusicPlayer, { target, props })
  flushSync()

  return {
    component,
    unmount: () => unmount(component),
  }
}
