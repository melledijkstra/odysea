import type {
  Device,
  Episode,
  PlaybackState as ApiPlaybackState,
  Track as ApiTrack,
} from '@melledijkstra/api'

export const apiDeviceFixture: Device = {
  id: 'ext-device-1',
  is_active: true,
  is_private_session: false,
  is_restricted: false,
  name: 'Living Room Speaker',
  type: 'speaker',
  volume_percent: 72,
  supports_volume: true,
}

export const localSdkDeviceFixture: Device = {
  id: 'sdk-device-1',
  is_active: true,
  is_private_session: false,
  is_restricted: false,
  name: 'Mizu Player',
  type: 'computer',
  volume_percent: 55,
  supports_volume: true,
}

export const apiTrackFixture: ApiTrack = {
  album: {
    album_type: 'album',
    total_tracks: 8,
    available_markets: ['US'],
    external_urls: { spotify: 'https://open.spotify.com/album/album-101' },
    href: 'https://api.spotify.com/v1/albums/album-101',
    id: 'album-101',
    images: [
      {
        url: 'https://example.com/album-101.jpg',
        height: 640,
        width: 640,
      },
    ],
    name: 'Sample Album',
    release_date: '2024-03-15',
    release_date_precision: 'day',
    type: 'album',
    uri: 'spotify:album:album-101',
    artists: [
      {
        external_urls: {
          spotify: 'https://open.spotify.com/artist/artist-101',
        },
        href: 'https://api.spotify.com/v1/artists/artist-101',
        id: 'artist-101',
        name: 'Sample Artist',
        uri: 'spotify:artist:artist-101',
        type: 'artist',
      },
    ],
  },
  artists: [
    {
      external_urls: { spotify: 'https://open.spotify.com/artist/artist-101' },
      href: 'https://api.spotify.com/v1/artists/artist-101',
      id: 'artist-101',
      name: 'Sample Artist',
      uri: 'spotify:artist:artist-101',
      type: 'artist',
    },
  ],
  available_markets: ['US'],
  disc_number: 1,
  duration_ms: 210000,
  explicit: false,
  external_ids: { isrc: 'USXXX2400101' },
  external_urls: { spotify: 'https://open.spotify.com/track/track-101' },
  href: 'https://api.spotify.com/v1/tracks/track-101',
  id: 'track-101',
  name: 'Sample Track',
  popularity: 60,
  preview_url: null,
  track_number: 1,
  uri: 'spotify:track:track-101',
  is_local: false,
  type: 'track',
}

export const apiEpisodeFixture: Episode = {
  id: 'episode-201',
  uri: 'spotify:episode:episode-201',
  name: 'Sample Podcast Episode',
  duration_ms: 1800000,
  type: 'episode',
}

const baseActions: ApiPlaybackState['actions'] = {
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
}

export const apiPlaybackStateTrackFixture: ApiPlaybackState = {
  device: apiDeviceFixture,
  repeat_state: 'context',
  shuffle_state: true,
  context: {
    type: 'playlist',
    href: 'https://api.spotify.com/v1/playlists/playlist-1',
    external_urls: { spotify: 'https://open.spotify.com/playlist/playlist-1' },
    uri: 'spotify:playlist:playlist-1',
  },
  timestamp: 1700000000000,
  progress_ms: 42000,
  is_playing: true,
  item: apiTrackFixture,
  currently_playing_type: 'track',
  actions: baseActions,
}

export const apiPlaybackStateIdleFixture: ApiPlaybackState = {
  device: apiDeviceFixture,
  repeat_state: 'off',
  shuffle_state: false,
  context: null,
  timestamp: 1700000000000,
  progress_ms: null,
  is_playing: false,
  item: null,
  currently_playing_type: 'unknown',
  actions: baseActions,
}

export const apiPlaybackStateEpisodeFixture: ApiPlaybackState = {
  device: apiDeviceFixture,
  repeat_state: 'track',
  shuffle_state: false,
  context: null,
  timestamp: 1700000000000,
  progress_ms: 15000,
  is_playing: true,
  item: apiEpisodeFixture,
  currently_playing_type: 'episode',
  actions: baseActions,
}

export const sdkPlaybackStateFixture: Spotify.PlaybackState = {
  context: {
    metadata: null,
    uri: null,
  },
  disallows: {},
  duration: 210000,
  paused: false,
  position: 12000,
  loading: false,
  timestamp: 1700000000000,
  repeat_mode: 0,
  shuffle: false,
  restrictions: {},
  track_window: {
    current_track: {
      id: 'sdk-track-1',
      media_type: 'audio',
      track_type: 'audio',
      linked_from: { uri: null, id: null },
      uid: 'sdk-track-1',
      uri: 'spotify:track:sdk-track-1',
      type: 'track',
      name: 'SDK Sample Track',
      duration_ms: 210000,
      artists: [
        {
          name: 'SDK Sample Artist',
          uri: 'spotify:artist:sdk-artist-1',
          url: 'https://api.spotify.com/v1/artists/sdk-artist-1',
        },
      ],
      album: {
        name: 'SDK Sample Album',
        uri: 'spotify:album:sdk-album-1',
        images: [
          {
            url: 'https://example.com/sdk-cover.jpg',
            height: 640,
            width: 640,
          },
        ],
      },
      is_playable: true,
    },
    next_tracks: [],
    previous_tracks: [],
  },
  playback_id: 'pb-1',
  playback_quality: 'HIGH',
  playback_features: {
    hifi_status: 'NONE',
  },
}
