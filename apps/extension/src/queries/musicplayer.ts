import type { MusicPlayerInterface, Playlist } from 'MusicPlayer'
import { minutes } from '@melledijkstra/toolbox'
import { createInfiniteQuery } from '@tanstack/svelte-query'

export const PLAYLISTS_PAGE_SIZE = 20
export const TRACKS_PAGE_SIZE = 100

const getNextOffset = (lastPage: {
  hasMore: boolean
  offset: number
  limit: number
}) => (lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined)

export interface PlaylistsQueryParams {
  controller: MusicPlayerInterface
  pageSize?: number
}

export function usePlaylistsQuery(getParams: () => PlaylistsQueryParams) {
  return createInfiniteQuery(() => {
    const { controller, pageSize = PLAYLISTS_PAGE_SIZE } = getParams()
    return {
      queryKey: ['musicplayer', 'playlists'],
      queryFn: ({ pageParam }) =>
        controller.getPlaylists({
          limit: pageSize,
          offset: pageParam,
        }),
      initialPageParam: 0,
      getNextPageParam: getNextOffset,
      staleTime: minutes(5),
    }
  })
}

export interface PlaylistTracksQueryParams {
  controller: MusicPlayerInterface
  playlist: Playlist | null
  pageSize?: number
}

export function usePlaylistTracksQuery(
  getParams: () => PlaylistTracksQueryParams
) {
  return createInfiniteQuery(() => {
    const { controller, playlist, pageSize = TRACKS_PAGE_SIZE } = getParams()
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
      enabled: !!playlist,
      staleTime: minutes(5),
    }
  })
}
