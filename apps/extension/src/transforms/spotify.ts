import type {
  Artist as SpotifyArtist,
  Track as SpotifyTrack,
  PlaybackState as ApiPlaybackState,
  Playlist as SpotifyPlaylist,
} from '@melledijkstra/api'
import type { Playlist, PlaybackState, Track, Album, Artist } from 'MusicPlayer'

export function convertAlbumToMPAlbum(album: SpotifyTrack['album']): Album {
  const artist = album.artists?.[0]
  return {
    id: album.id,
    uri: album.uri,
    title: album.name,
    artist: artist && convertSpotifyArtistToMPArtist(artist),
    releaseDate: album.release_date,
    coverArtUrl: album.images?.[0]?.url || undefined,
    type: 'album',
  }
}

export function convertSpotifyArtistToMPArtist(artist: SpotifyArtist): Artist {
  return {
    id: artist.id,
    uri: artist.uri,
    name: artist.name,
    type: 'artist',
  }
}

export function convertSpotifyTrackToMPTrack(track: SpotifyTrack): Track {
  const mainArtist = track.artists?.[0]
  return {
    id: track.id,
    uri: track.uri,
    title: track.name,
    artist: mainArtist
      ? convertSpotifyArtistToMPArtist(mainArtist)
      : {
          id: '',
          uri: '',
          name: 'Unknown Artist',
          type: 'artist',
        },
    album: convertAlbumToMPAlbum(track.album),
    duration_ms: track.duration_ms,
    coverArtUrl: track.album?.images?.[0]?.url || undefined,
    type: 'track',
  }
}

export const convertSpotifyPlaylist = (
  playlist: SpotifyPlaylist
): Playlist => ({
  id: playlist.id,
  uri: playlist.uri,
  title: playlist.name,
  description: playlist.description || '',
  coverArtUrl: playlist.images?.[0]?.url || undefined,
  trackCount: playlist.tracks?.total,
  owner: playlist.owner?.display_name || undefined,
  type: 'playlist',
})

function isSpotifyTrack(item: ApiPlaybackState['item']): item is SpotifyTrack {
  return (
    item?.type === 'track' &&
    'album' in item &&
    item.album != null &&
    'artists' in item &&
    Array.isArray(item.artists)
  )
}

function mapApiRepeatState(
  repeatState: ApiPlaybackState['repeat_state']
): number {
  if (repeatState === 'track') return 1
  if (repeatState === 'context') return 2
  return 0
}

export const convertApiPlaybackState = (
  state: ApiPlaybackState
): PlaybackState => {
  const device = state.device
  const repeatMode = mapApiRepeatState(state.repeat_state)

  return {
    isPlaying: state.is_playing,
    volume: device?.volume_percent ?? 0,
    position_ms: state.progress_ms ?? 0,
    shuffle: state.shuffle_state,
    repeatMode,
    currentItem: isSpotifyTrack(state.item)
      ? convertSpotifyTrackToMPTrack(state.item)
      : undefined,
  }
}

export const convertPlayerState = (
  state: Spotify.PlaybackState,
  currentState?: PlaybackState
): PlaybackState => {
  const currentTrack = state.track_window?.current_track
  if (currentTrack?.type !== 'track') {
    return {
      isPlaying: !state.paused,
      position_ms: state.position ?? 0,
      volume: currentState?.volume ?? 0,
      shuffle: state.shuffle ?? currentState?.shuffle ?? false,
      repeatMode: state.repeat_mode ?? currentState?.repeatMode ?? 0,
      currentItem: undefined,
    }
  }

  const album = currentTrack.album
  const mainArtist = currentTrack.artists?.[0]
  const artist: Artist = mainArtist
    ? {
        id: mainArtist.uri,
        uri: mainArtist.uri,
        name: mainArtist.name,
        type: 'artist',
      }
    : {
        id: '',
        uri: '',
        name: '',
        type: 'artist',
      }

  return {
    isPlaying: !state.paused,
    position_ms: state.position,
    volume: currentState?.volume ?? 0,
    shuffle: state.shuffle ?? currentState?.shuffle ?? false,
    repeatMode: state.repeat_mode ?? currentState?.repeatMode ?? 0,
    currentItem: {
      id: currentTrack.uri,
      uri: currentTrack.uri,
      title: currentTrack.name,
      duration_ms: currentTrack.duration_ms,
      artist,
      album: {
        id: album.uri,
        uri: album.uri,
        title: album.name,
        artist,
        coverArtUrl: album.images?.[0]?.url,
        type: 'album',
      },
      type: 'track',
    },
  }
}
