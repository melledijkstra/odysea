import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { AuthClient } from '@melledijkstra/auth'
import { SpotifyApiService } from './SpotifyApiService'
import {
  playlistWithCoverFixture,
  playlistWithNullImagesFixture,
} from '@/fixtures/spotify/playlists'
import { apiTrackFixture } from '@/fixtures/spotify/api-playback'

const mockApiClient = {
  userPlaylists: vi.fn(),
  getPlaylistItems: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  nextTrack: vi.fn(),
  previousTrack: vi.fn(),
  setVolume: vi.fn(),
  seek: vi.fn(),
  getPlaybackState: vi.fn(),
  toggleShuffle: vi.fn(),
  toggleRepeatMode: vi.fn(),
  availableDevices: vi.fn(),
  transferPlaybackDevice: vi.fn(),
}

vi.mock('@melledijkstra/api', () => ({
  SpotifyApiClient: vi.fn(function () {
    return mockApiClient
  }),
}))

describe('SpotifyApiService', () => {
  let service: SpotifyApiService

  beforeEach(() => {
    vi.clearAllMocks()
    const mockAuth = {
      getAuthToken: vi.fn().mockResolvedValue('test-token'),
    } as unknown as AuthClient
    service = new SpotifyApiService(mockAuth)
  })

  describe('getPlaylists', () => {
    it('forwards pagination options and transforms playlists', async () => {
      mockApiClient.userPlaylists.mockResolvedValueOnce({
        items: [playlistWithCoverFixture, playlistWithNullImagesFixture],
        total: 30,
        limit: 20,
        offset: 0,
        next: 'https://api.spotify.com/v1/me/playlists?offset=20&limit=20',
        hasMore: true,
      })

      const result = await service.getPlaylists({ limit: 20, offset: 0 })

      expect(mockApiClient.userPlaylists).toHaveBeenCalledWith({
        limit: 20,
        offset: 0,
      })
      expect(result.total).toBe(30)
      expect(result.hasMore).toBe(true)
      expect(result.items).toHaveLength(2)
      expect(result.items[0].coverArtUrl).toBe(
        'https://example.com/playlist-cover.jpg'
      )
      expect(result.items[1].coverArtUrl).toBeUndefined()
    })

    it('propagates API errors instead of swallowing them', async () => {
      mockApiClient.userPlaylists.mockRejectedValueOnce(
        new Error('Spotify API error (401): The access token expired')
      )

      await expect(service.getPlaylists()).rejects.toThrow(
        'Spotify API error (401): The access token expired'
      )
    })
  })

  describe('getPlaylistItems', () => {
    it('forwards pagination options and transforms playlist tracks', async () => {
      mockApiClient.getPlaylistItems.mockResolvedValueOnce({
        items: [apiTrackFixture],
        total: 120,
        limit: 100,
        offset: 0,
        next: 'https://api.spotify.com/v1/playlists/playlist-1/tracks?offset=100&limit=100',
        hasMore: true,
      })

      const result = await service.getPlaylistItems('playlist-1', {
        limit: 100,
        offset: 0,
      })

      expect(mockApiClient.getPlaylistItems).toHaveBeenCalledWith(
        'playlist-1',
        {
          limit: 100,
          offset: 0,
        }
      )
      expect(result.total).toBe(120)
      expect(result.hasMore).toBe(true)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].uri).toBe(apiTrackFixture.uri)
    })
  })

  describe('play', () => {
    it('forwards structured context playback options to SpotifyApiClient', async () => {
      mockApiClient.play.mockResolvedValueOnce(undefined)

      await service.play({
        context_uri: 'spotify:playlist:playlist-1',
        offset: { uri: 'spotify:track:track-101' },
      })

      expect(mockApiClient.play).toHaveBeenCalledWith({
        context_uri: 'spotify:playlist:playlist-1',
        offset: { uri: 'spotify:track:track-101' },
      })
    })
  })
})
