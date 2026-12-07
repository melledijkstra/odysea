import { describe, it, expect } from 'vitest'
import { convertApiPlaybackState, convertPlayerState } from './spotify'
import {
  apiPlaybackStateEpisodeFixture,
  apiPlaybackStateIdleFixture,
  apiPlaybackStateTrackFixture,
  sdkPlaybackStateFixture,
} from '@/fixtures/spotify/api-playback'

describe('convertApiPlaybackState', () => {
  it('converts a valid track playback state', () => {
    const result = convertApiPlaybackState(apiPlaybackStateTrackFixture)

    expect(result).toEqual({
      isPlaying: true,
      volume: 72,
      position_ms: 42000,
      shuffle: true,
      repeatMode: 2,
      currentItem: {
        id: 'track-101',
        uri: 'spotify:track:track-101',
        title: 'Sample Track',
        artist: {
          id: 'artist-101',
          uri: 'spotify:artist:artist-101',
          name: 'Sample Artist',
          type: 'artist',
        },
        album: {
          id: 'album-101',
          uri: 'spotify:album:album-101',
          title: 'Sample Album',
          artist: {
            id: 'artist-101',
            uri: 'spotify:artist:artist-101',
            name: 'Sample Artist',
            type: 'artist',
          },
          releaseDate: '2024-03-15',
          coverArtUrl: 'https://example.com/album-101.jpg',
          type: 'album',
        },
        duration_ms: 210000,
        coverArtUrl: 'https://example.com/album-101.jpg',
        type: 'track',
      },
    })
  })

  it('handles null item (idle session) without throwing', () => {
    const result = convertApiPlaybackState(apiPlaybackStateIdleFixture)

    expect(result).toEqual({
      isPlaying: false,
      volume: 72,
      position_ms: 0,
      shuffle: false,
      repeatMode: 0,
      currentItem: undefined,
    })
  })

  it('handles non-track items (episodes/ads) without throwing', () => {
    const result = convertApiPlaybackState(apiPlaybackStateEpisodeFixture)

    expect(result).toEqual({
      isPlaying: true,
      volume: 72,
      position_ms: 15000,
      shuffle: false,
      repeatMode: 1,
      currentItem: undefined,
    })
  })
})

describe('convertPlayerState', () => {
  it('converts a valid SDK track playback state', () => {
    const result = convertPlayerState(sdkPlaybackStateFixture)

    expect(result.isPlaying).toBe(true)
    expect(result.position_ms).toBe(12000)
    expect(result.currentItem?.title).toBe('SDK Sample Track')
    expect(result.currentItem?.artist.name).toBe('SDK Sample Artist')
  })

  it('handles non-track SDK playback items cleanly', () => {
    const adState: Spotify.PlaybackState = {
      ...sdkPlaybackStateFixture,
      track_window: {
        ...sdkPlaybackStateFixture.track_window,
        current_track: {
          ...sdkPlaybackStateFixture.track_window.current_track,
          type: 'ad',
        },
      },
    }

    const result = convertPlayerState(adState)
    expect(result.currentItem).toBeUndefined()
    expect(result.isPlaying).toBe(true)
  })
})
