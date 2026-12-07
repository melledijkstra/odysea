import type { Playlist } from '@melledijkstra/api'

const generatePlaylist = (overrides: Partial<Playlist> = {}): Playlist => ({
  collaborative: false,
  description: '',
  external_urls: {
    spotify: 'https://open.spotify.com/playlist/64VMLRwsMyKeeP8G0F6XIM',
  },
  href: 'https://api.spotify.com/v1/playlists/64VMLRwsMyKeeP8G0F6XIM',
  id: '64VMLRwsMyKeeP8G0F6XIM',
  images: [
    {
      height: null,
      url: 'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84e472a8b309e090f7af3b24d3',
      width: null,
    },
  ],
  name: 'Test Playlist',
  owner: {
    display_name: 'John Doe',
    external_urls: {
      spotify: 'https://open.spotify.com/user/1187898094',
    },
    href: 'https://api.spotify.com/v1/users/1187898094',
    id: '1187898094',
    type: 'user',
    uri: 'spotify:user:1187898094',
  },
  primary_color: null,
  public: true,
  snapshot_id: 'AAAApVGadsFV09orZPYCCWFTsqN3hy2j',
  tracks: {
    href: 'https://api.spotify.com/v1/playlists/64VMLRwsMyKeeP8G0F6XIM/tracks',
    total: 114,
  },
  type: 'playlist',
  uri: 'spotify:playlist:64VMLRwsMyKeeP8G0F6XIM',
  ...overrides,
})

export const playlists: Playlist[] = [
  generatePlaylist({
    id: 'playlist-1',
    uri: 'spotify:playlist:playlist-1',
    name: '#1 Test Playlist',
  }),
  generatePlaylist({
    id: 'playlist-2',
    uri: 'spotify:playlist:playlist-2',
    name: '#2 Test Playlist',
  }),
  generatePlaylist({
    id: 'playlist-3',
    uri: 'spotify:playlist:playlist-3',
    name: '#3 Test Playlist',
  }),
  generatePlaylist({
    id: 'playlist-4',
    uri: 'spotify:playlist:playlist-4',
    name: '#4 Test Playlist',
  }),
]

export const playlistWithCoverFixture: Playlist = generatePlaylist({
  id: 'playlist-cover',
  uri: 'spotify:playlist:playlist-cover',
  name: 'Cover Art Playlist',
  description: 'Playlist with valid cover image',
  images: [
    {
      height: 640,
      width: 640,
      url: 'https://example.com/playlist-cover.jpg',
    },
  ],
})

export const playlistWithNullImagesFixture: Playlist = generatePlaylist({
  id: 'playlist-null-images',
  uri: 'spotify:playlist:playlist-null-images',
  name: 'Empty Playlist Null Images',
  images: null,
  tracks: {
    href: 'https://api.spotify.com/v1/playlists/playlist-null-images/tracks',
    total: 0,
  },
})

export const playlistWithEmptyImagesFixture: Playlist = generatePlaylist({
  id: 'playlist-empty-images',
  uri: 'spotify:playlist:playlist-empty-images',
  name: 'Empty Playlist No Images',
  images: [],
  tracks: {
    href: 'https://api.spotify.com/v1/playlists/playlist-empty-images/tracks',
    total: 0,
  },
})
