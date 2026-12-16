import type { MusicPlayerInterface, Playlist, SearchResults } from 'MusicPlayer'
import { minutes } from '@melledijkstra/toolbox'
import { createInfiniteQuery, createQuery } from '@tanstack/svelte-query'

export const PLAYLISTS_PAGE_SIZE = 20
export const TRACKS_PAGE_SIZE = 100
export const SEARCH_RESULTS_LIMIT = 5

const getNextOffset = (lastPage: {
  hasMore: boolean
  offset: number
  limit: number
}) => (lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined)

export interface PlaylistsQueryParams {
  controller: MusicPlayerInterface
  enabled?: boolean
  pageSize?: number
}

export function usePlaylistsQuery(getParams: () => PlaylistsQueryParams) {
  return createInfiniteQuery(() => {
    const {
      controller,
      enabled = true,
      pageSize = PLAYLISTS_PAGE_SIZE,
    } = getParams()
    return {
      queryKey: ['musicplayer', 'playlists'],
      queryFn: ({ pageParam }) =>
        controller.getPlaylists({
          limit: pageSize,
          offset: pageParam,
        }),
      initialPageParam: 0,
      getNextPageParam: getNextOffset,
      enabled,
      staleTime: minutes(5),
    }
  })
}

export interface PlaylistTracksQueryParams {
  controller: MusicPlayerInterface
  playlist: Playlist | null
  enabled?: boolean
  pageSize?: number
}

export function usePlaylistTracksQuery(
  getParams: () => PlaylistTracksQueryParams
) {
  return createInfiniteQuery(() => {
    const {
      controller,
      playlist,
      enabled = true,
      pageSize = TRACKS_PAGE_SIZE,
    } = getParams()
    return {
      queryKey: ['musicplayer', 'tracks', playlist?.id],
      queryFn: async ({ pageParam }) => {
        if (!playlist) {
          return {
            items: [],
            total: 0,
            limit: pageSize,
            offset: 0,
            next: null,
            hasMore: false,
          }
        }
        return controller.getPlaylistItems(playlist, {
          limit: pageSize,
          offset: pageParam,
        })
      },
      initialPageParam: 0,
      getNextPageParam: getNextOffset,
      enabled: enabled && Boolean(playlist),
      staleTime: minutes(5),
    }
  })
}

export interface MusicSearchQueryParams {
  controller: MusicPlayerInterface
  query: string
  enabled?: boolean
  limit?: number
}

export function useMusicSearchQuery(getParams: () => MusicSearchQueryParams) {
  return createQuery(() => {
    const {
      controller,
      query,
      enabled = true,
      limit = SEARCH_RESULTS_LIMIT,
    } = getParams()
    const trimmedQuery = query.trim()
    return {
      queryKey: ['musicplayer', 'search', trimmedQuery, limit],
      queryFn: async (): Promise<SearchResults> => {
        if (!trimmedQuery || !controller.search) {
          return { tracks: [], playlists: [] }
        }
        return controller.search(trimmedQuery, { limit })
      },
      enabled: enabled && Boolean(controller.search) && trimmedQuery.length > 0,
      staleTime: minutes(2),
    }
  })
}
