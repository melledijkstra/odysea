import type { PlaybackState } from 'MusicPlayer'

export type MusicPlayerState = {
  playback: PlaybackState
}

export const MPState = $state<MusicPlayerState>({
  playback: {
    isPlaying: false,
    shuffle: false,
    position_ms: 0,
    currentItem: undefined,
    volume: 50, // 0-100
  },
})
