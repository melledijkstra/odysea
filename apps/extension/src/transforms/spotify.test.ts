import { describe, it, expect } from 'vitest'
import {
  convertApiPlaybackState,
  convertPlayerState,
  convertSpotifyPlaylist,
  convertSpotifyTrackToMPTrack,
} from './spotify'
import {
  apiPlaybackStateEpisodeFixture,
  apiPlaybackStateIdleFixture,
  apiPlaybackStateTrackFixture,
  apiTrackFixture,
  sdkPlaybackStateFixture,
} from '@/fixtures/spotify/api-playback'
import {
  playlistWithCoverFixture,
  playlistWithEmptyImagesFixture,
  playlistWithNullImagesFixture,
} from '@/fixtures/spotify/playlists'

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

describe('convertSpotifyPlaylist', () => {
  it('converts a playlist with cover art', () => {
    const result = convertSpotifyPlaylist(playlistWithCoverFixture)

    expect(result).toEqual({
      id: 'playlist-cover',
      uri: 'spotify:playlist:playlist-cover',
      title: 'Cover Art Playlist',
      description: 'Playlist with valid cover image',
      coverArtUrl: 'https://example.com/playlist-cover.jpg',
      trackCount: 114,
      owner: 'John Doe',
      type: 'playlist',
    })
  })

  it('returns undefined coverArtUrl when images is null', () => {
    const result = convertSpotifyPlaylist(playlistWithNullImagesFixture)

    expect(result.coverArtUrl).toBeUndefined()
    expect(result.trackCount).toBe(0)
  })

  it('returns undefined coverArtUrl when images is empty', () => {
    const result = convertSpotifyPlaylist(playlistWithEmptyImagesFixture)

    expect(result.coverArtUrl).toBeUndefined()
  })
})

describe('convertSpotifyTrackToMPTrack', () => {
  it('returns undefined coverArtUrl and fallback artist when album images and artists are empty', () => {
    const result = convertSpotifyTrackToMPTrack({
      ...apiTrackFixture,
      artists: [],
      album: {
        ...apiTrackFixture.album,
        images: [],
      },
    })

    expect(result.coverArtUrl).toBeUndefined()
    expect(result.album.coverArtUrl).toBeUndefined()
    expect(result.artist.name).toBe('Unknown Artist')
  })
})
