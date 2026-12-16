import type {
  Device,
  Episode,
  PlaybackState,
  Playlist,
  PlaylistTrackItem,
  Track,
} from '../definitions/spotify'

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

export const SPOTIFY_LOCAL_TRACK_FIXTURE: Track = {
  ...SPOTIFY_TRACK_FIXTURE,
  id: 'local-track-1',
  name: 'Local File Track',
  uri: 'spotify:local:Example+Artist:Example+Album:Local+File+Track:180',
  is_local: true,
}

export const SPOTIFY_EPISODE_FIXTURE: Episode = {
  id: 'episode-1',
  uri: 'spotify:episode:episode-1',
  name: 'Example Podcast Episode',
  duration_ms: 900000,
  type: 'episode',
}

export const SPOTIFY_PLAYLIST_FIXTURE: Playlist = {
  collaborative: false,
  description: 'A sample playlist for testing',
  external_urls: { spotify: 'https://open.spotify.com/playlist/playlist-1' },
  href: 'https://api.spotify.com/v1/playlists/playlist-1',
  id: 'playlist-1',
  images: [
    {
      url: 'https://example.com/playlist-1.jpg',
      height: 640,
      width: 640,
    },
  ],
  name: 'Sample Playlist',
  owner: {
    display_name: 'Test User',
    external_urls: { spotify: 'https://open.spotify.com/user/test-user' },
    href: 'https://api.spotify.com/v1/users/test-user',
    id: 'test-user',
    uri: 'spotify:user:test-user',
    type: 'user',
  },
  primary_color: null,
  public: false,
  snapshot_id: 'snapshot-1',
  tracks: {
    href: 'https://api.spotify.com/v1/playlists/playlist-1/tracks',
    total: 42,
  },
  uri: 'spotify:playlist:playlist-1',
  type: 'playlist',
}

export const SPOTIFY_COLLABORATIVE_PLAYLIST_FIXTURE: Playlist = {
  ...SPOTIFY_PLAYLIST_FIXTURE,
  id: 'playlist-2',
  name: 'Collaborative Playlist',
  collaborative: true,
  images: null,
  tracks: {
    href: 'https://api.spotify.com/v1/playlists/playlist-2/tracks',
    total: 0,
  },
  uri: 'spotify:playlist:playlist-2',
}

export const SPOTIFY_PLAYLISTS_PAGE_1_FIXTURE = {
  items: [SPOTIFY_PLAYLIST_FIXTURE],
  total: 25,
  limit: 20,
  offset: 0,
  next: 'https://api.spotify.com/v1/me/playlists?offset=20&limit=20',
}

export const SPOTIFY_PLAYLISTS_PAGE_2_FIXTURE = {
  items: [SPOTIFY_COLLABORATIVE_PLAYLIST_FIXTURE],
  total: 25,
  limit: 20,
  offset: 20,
  next: null,
}

export const SPOTIFY_PLAYLIST_ITEMS_PAGE_FIXTURE: {
  items: Array<PlaylistTrackItem | null>
  total: number
  limit: number
  offset: number
  next: string | null
} = {
  items: [
    { track: SPOTIFY_TRACK_FIXTURE, is_local: false },
    { track: null, is_local: false },
    { track: SPOTIFY_LOCAL_TRACK_FIXTURE, is_local: true },
    { track: SPOTIFY_EPISODE_FIXTURE, is_local: false },
    null,
  ],
  total: 150,
  limit: 100,
  offset: 0,
  next: 'https://api.spotify.com/v1/playlists/playlist-1/tracks?offset=100&limit=100',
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

export const SPOTIFY_SEARCH_RESPONSE_FIXTURE = {
  tracks: {
    items: [SPOTIFY_TRACK_FIXTURE, null],
    total: 12,
    limit: 5,
    offset: 0,
    next: 'https://api.spotify.com/v1/search?query=lofi&type=track&offset=5&limit=5',
  },
  playlists: {
    items: [
      SPOTIFY_PLAYLIST_FIXTURE,
      null,
      SPOTIFY_COLLABORATIVE_PLAYLIST_FIXTURE,
    ],
    total: 2,
    limit: 5,
    offset: 0,
    next: null,
  },
}
