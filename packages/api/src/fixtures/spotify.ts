import type { Device, PlaybackState, Track } from '../definitions/spotify'

export const SPOTIFY_DEVICE_FIXTURE: Device = {
  id: 'device-1',
  is_active: true,
  is_private_session: false,
  is_restricted: false,
  name: 'Test Speaker',
  type: 'speaker',
  volume_percent: 65,
  supports_volume: true,
}

export const SPOTIFY_TRACK_FIXTURE: Track = {
  album: {
    album_type: 'album',
    total_tracks: 10,
    available_markets: ['US'],
    external_urls: { spotify: 'https://open.spotify.com/album/album-1' },
    href: 'https://api.spotify.com/v1/albums/album-1',
    id: 'album-1',
    images: [
      {
        url: 'https://example.com/cover.jpg',
        height: 640,
        width: 640,
      },
    ],
    name: 'Example Album',
    release_date: '2024-01-01',
    release_date_precision: 'day',
    type: 'album',
    uri: 'spotify:album:album-1',
    artists: [
      {
        external_urls: { spotify: 'https://open.spotify.com/artist/artist-1' },
        href: 'https://api.spotify.com/v1/artists/artist-1',
        id: 'artist-1',
        name: 'Example Artist',
        uri: 'spotify:artist:artist-1',
        type: 'artist',
      },
    ],
  },
  artists: [
    {
      external_urls: { spotify: 'https://open.spotify.com/artist/artist-1' },
      href: 'https://api.spotify.com/v1/artists/artist-1',
      id: 'artist-1',
      name: 'Example Artist',
      uri: 'spotify:artist:artist-1',
      type: 'artist',
    },
  ],
  available_markets: ['US'],
  disc_number: 1,
  duration_ms: 180000,
  explicit: false,
  external_ids: { isrc: 'USXXX2400001' },
  external_urls: { spotify: 'https://open.spotify.com/track/track-1' },
  href: 'https://api.spotify.com/v1/tracks/track-1',
  id: 'track-1',
  name: 'Example Track',
  popularity: 50,
  preview_url: null,
  track_number: 1,
  uri: 'spotify:track:track-1',
  is_local: false,
  type: 'track',
}

export const SPOTIFY_PLAYBACK_STATE_FIXTURE: PlaybackState = {
  device: SPOTIFY_DEVICE_FIXTURE,
  repeat_state: 'off',
  shuffle_state: false,
  context: {
    type: 'playlist',
    href: 'https://api.spotify.com/v1/playlists/playlist-1',
    external_urls: { spotify: 'https://open.spotify.com/playlist/playlist-1' },
    uri: 'spotify:playlist:playlist-1',
  },
  timestamp: 1700000000000,
  progress_ms: 30000,
  is_playing: true,
  item: SPOTIFY_TRACK_FIXTURE,
  currently_playing_type: 'track',
  actions: {
    interrupting_playback: false,
    pausing: false,
    resuming: false,
    seeking: false,
    skipping_next: false,
    skipping_prev: false,
    toggling_repeat_context: false,
    toggling_shuffle: false,
    toggling_repeat_track: false,
    transferring_playback: false,
  },
}
