import { Logger } from '@/logger'
import { spotifyState } from '@/modules/spotify/spotify.state.svelte'
import { SpotifyApiClient } from '@melledijkstra/api'
import type { AuthClient } from '@melledijkstra/auth'
import { authState } from '@/oauth2/auth.state.svelte'
import type {
  Album,
  PageParams,
  PaginatedResult,
  PlayContext,
  PlaybackState,
  Playlist,
  SearchResults,
  Track,
} from 'MusicPlayer'
import type { ILogger } from '@melledijkstra/toolbox'
import {
  convertApiPlaybackState,
  convertPlayerState,
  convertSpotifyPlaylist,
  convertSpotifyTrackToMPTrack,
} from '@/transforms/spotify'
import { BaseMusicController } from './BaseMusicController'
import { SpotifyPlayerService } from '@/services/SpotifyPlayerService'
import { CrossTabLock, TabLockStatus } from '@/utils/crossTabLock'
import { addNotification } from '@/stores/notifications.svelte'

export const RECONCILE_DELAY_MS = 400
export const POLL_INTERVAL_MS = 5000
export const SPOTIFY_PLAYER_LOCK_NAME = 'odysea:spotify-web-playback-sdk'

export interface SpotifyControllerDeps {
  authClient?: AuthClient
  apiClient?: SpotifyApiClient
  playerService?: SpotifyPlayerService
  tabLock?: CrossTabLock
}

function normalizeRepeatMode(repeatMode: string | number): number {
  if (repeatMode === 1 || repeatMode === 'track') return 1
  if (repeatMode === 2 || repeatMode === 'context') return 2
  return 0
}

export class SpotifyController extends BaseMusicController implements ILogger {
  logger: Logger = new Logger('SpotifyController')

  protected authClient: AuthClient
  protected playerService: SpotifyPlayerService
  protected apiClient: SpotifyApiClient
  private readonly tabLock: CrossTabLock

  private initialized: boolean = false
  public isPlayerActive: boolean = false
  private currentAuthState: boolean = false
  private stateVersion: number = 0
  private syncTimer?: ReturnType<typeof setTimeout>
  private pollTimer?: ReturnType<typeof setInterval>

  constructor(
    state: { playback: PlaybackState },
    deps: SpotifyControllerDeps = {}
  ) {
    super(state)
    this.authClient = deps.authClient ?? authState.clients.spotify
    this.apiClient = deps.apiClient ?? new SpotifyApiClient(this.authClient)
    this.playerService =
      deps.playerService ??
      new SpotifyPlayerService(this.authClient, this.state.playback.volume)
    this.tabLock = deps.tabLock ?? new CrossTabLock(SPOTIFY_PLAYER_LOCK_NAME)
    this.tabLock.setOnLockReleased(() => {
      this.handleExternalLockReleased()
    })

    this.playerService.setCallbacks({
      onStateChanged: (playerState) => {
        this.playerStateChanged(playerState).catch((err) => {
          this.logger.warn('Failed to handle player state change:', err)
        })
      },
      onReady: (deviceId) => this.handlePlayerReady(deviceId),
      onNotReady: () => this.handlePlayerNotReady(),
    })
  }

  get auth(): AuthClient {
    return this.authClient
  }

  async getPlaylistItems(
    playlist: Playlist,
    options?: PageParams
  ): Promise<PaginatedResult<Track>> {
    const page = await this.apiClient.getPlaylistItems(playlist.id, options)
    return {
      ...page,
      items: page.items.map(convertSpotifyTrackToMPTrack),
    }
  }

  async getPlaylists(options?: PageParams): Promise<PaginatedResult<Playlist>> {
    const page = await this.apiClient.userPlaylists(options)
    return {
      ...page,
      items: page.items.map(convertSpotifyPlaylist),
    }
  }

  async search(query: string, options?: PageParams): Promise<SearchResults> {
    const trimmedQuery = query.trim()
    if (!trimmedQuery) {
      return { tracks: [], playlists: [] }
    }

    const response = await this.apiClient.search(
      trimmedQuery,
      ['track', 'playlist'],
      options
    )

    return {
      tracks: (response.tracks?.items ?? []).map(convertSpotifyTrackToMPTrack),
      playlists: (response.playlists?.items ?? []).map(convertSpotifyPlaylist),
    }
  }

  async switchRepeatMode(repeatMode: string | number): Promise<void> {
    const normalizedMode = normalizeRepeatMode(repeatMode)
    await this.apiClient.toggleRepeatMode(repeatMode)
    this.state.playback.repeatMode = normalizedMode
    if (!this.isPlayerActive) {
      this.scheduleSync()
    }
  }

  async initialize() {
    if (this.initialized) {
      this.logger.log('SpotifyController is already initialized')
      return
    }

    this.initialized = true
    this.currentAuthState = await this.authClient.isAuthenticated()
    if (!this.initialized) return

    if (this.currentAuthState) {
      await this.activateWithTabLock()
    }
  }

  async handleAuthChange(isAuthenticated: boolean) {
    if (!this.initialized || this.currentAuthState === isAuthenticated) return
    this.currentAuthState = isAuthenticated

    this.logger.log('Spotify auth state changed reactively:', isAuthenticated)
    if (isAuthenticated) {
      await this.activateWithTabLock()
    } else {
      this.stateVersion++
      this.isPlayerActive = false
      this.cancelScheduledSync()
      this.stopPolling()
      this.stopPlaybackLoop()
      this.playerService.disconnect()
      this.tabLock.release()
      delete spotifyState.deviceId
      spotifyState.devices = []
      spotifyState.tabLockStatus = TabLockStatus.Pending
      spotifyState.isLoadingDevices = false
      spotifyState.transferringDeviceId = null
    }
  }

  async retryTabLock(): Promise<boolean> {
    if (!this.initialized || !this.currentAuthState) {
      return false
    }

    return this.activateWithTabLock()
  }

  onPanelOpen() {
    if (
      this.currentAuthState &&
      spotifyState.tabLockStatus !== TabLockStatus.HeldByOther
    ) {
      this.triggerSyncState()
    }
    this.updatePolling()
  }

  onPanelClose() {
    this.updatePolling()
  }

  destroy() {
    super.destroy()
    this.stateVersion++
    this.cancelScheduledSync()
    this.stopPolling()
    this.playerService.disconnect()
    this.tabLock.destroy()
    this.isPlayerActive = false
    this.initialized = false
    delete spotifyState.deviceId
    spotifyState.tabLockStatus = TabLockStatus.Pending
  }

  private async activateWithTabLock(): Promise<boolean> {
    const acquired = await this.acquireLockAndInitializePlayer()
    if (acquired && spotifyState.isPanelOpen) {
      await this.syncState()
    }
    this.updatePolling()
    return acquired
  }

  private async acquireLockAndInitializePlayer(): Promise<boolean> {
    const acquired = await this.tabLock.acquire()
    if (!this.initialized || !this.currentAuthState) {
      if (acquired) {
        this.tabLock.release()
      }
      return false
    }

    if (!acquired) {
      spotifyState.tabLockStatus = TabLockStatus.HeldByOther
      return false
    }

    spotifyState.tabLockStatus = TabLockStatus.Acquired
    try {
      await this.playerService.initialize()
    } catch (err) {
      this.logger.error('Failed to initialize Spotify player:', err)
    }
    return true
  }

  private handleExternalLockReleased() {
    if (
      !this.initialized ||
      !this.currentAuthState ||
      this.tabLock.isAcquired()
    ) {
      return
    }
    this.retryTabLock().catch((err) => {
      this.logger.warn('Failed to re-acquire Spotify tab lock:', err)
    })
  }

  private triggerSyncState() {
    this.syncState().catch((err) => {
      this.logger.warn('Failed to sync Spotify state', err)
    })
  }

  private syncPlaybackLoop() {
    if (this.state.playback.isPlaying) {
      this.setupPlaybackLoop(this.state.playback.position_ms)
    } else {
      this.stopPlaybackLoop()
    }
  }

  private scheduleSync(delayMs: number = RECONCILE_DELAY_MS) {
    this.cancelScheduledSync()
    this.syncTimer = setTimeout(() => {
      this.syncTimer = undefined
      this.triggerSyncState()
    }, delayMs)
  }

  private cancelScheduledSync() {
    if (this.syncTimer !== undefined) {
      clearTimeout(this.syncTimer)
      this.syncTimer = undefined
    }
  }

  private updatePolling() {
    const shouldPoll =
      spotifyState.isPanelOpen &&
      this.currentAuthState &&
      !this.isPlayerActive &&
      spotifyState.tabLockStatus !== TabLockStatus.HeldByOther
    if (shouldPoll && this.pollTimer === undefined) {
      this.pollTimer = setInterval(() => {
        this.triggerSyncState()
      }, POLL_INTERVAL_MS)
    } else if (!shouldPoll && this.pollTimer !== undefined) {
      this.stopPolling()
    }
  }

  private stopPolling() {
    if (this.pollTimer !== undefined) {
      clearInterval(this.pollTimer)
      this.pollTimer = undefined
    }
  }

  private async syncPlayerVolume(): Promise<void> {
    try {
      const volume = await this.playerService.getVolume()
      if (typeof volume === 'number') {
        this.state.playback.volume = Math.round(volume * 100)
      }
    } catch (err) {
      this.logger.warn('Failed to sync Spotify SDK volume:', err)
    }
  }

  async refreshDevices(): Promise<void> {
    spotifyState.isLoadingDevices = true
    try {
      const availableDevices = await this.apiClient.availableDevices()
      spotifyState.devices = availableDevices ?? []
    } catch (err) {
      this.logger.error('Failed to retrieve Spotify devices:', err)
    } finally {
      spotifyState.isLoadingDevices = false
    }
  }

  private handlePlayerReady(deviceId: string) {
    spotifyState.deviceId = deviceId
    this.syncPlayerVolume().catch((err) => {
      this.logger.warn('Failed to sync Spotify SDK volume:', err)
    })
    this.refreshDevices().catch((err) => {
      this.logger.error('Failed to retrieve Spotify devices:', err)
    })
  }

  private handlePlayerNotReady() {
    delete spotifyState.deviceId
    this.isPlayerActive = false
    this.updatePolling()
  }

  private markDeviceActive(deviceId?: string) {
    if (
      !deviceId ||
      !spotifyState.devices.some((device) => device.id === deviceId)
    ) {
      return
    }
    spotifyState.devices = spotifyState.devices.map((device) => ({
      ...device,
      is_active: device.id === deviceId,
    }))
  }

  async playerStateChanged(state: Spotify.PlaybackState | null) {
    this.stateVersion++
    if (!state) {
      this.isPlayerActive = false
      this.updatePolling()
      return
    }

    const wasActive = this.isPlayerActive
    this.isPlayerActive = true
    this.updatePolling()

    this.logger.log('playerStateChanged: Playback state changed', state)
    this.state.playback = convertPlayerState(state, this.state.playback)
    this.syncPlaybackLoop()

    if (!wasActive) {
      this.markDeviceActive(spotifyState.deviceId)
      await Promise.all([this.syncPlayerVolume(), this.refreshDevices()])
    }
  }

  private getFallbackDeviceId(): string | undefined {
    if (this.isPlayerActive) {
      return undefined
    }
    const hasActiveDevice = spotifyState.devices.some(
      (device) => device.is_active
    )
    return hasActiveDevice ? undefined : spotifyState.deviceId
  }

  async activateDevice(deviceIdToActivate: string) {
    if (spotifyState.transferringDeviceId) {
      return
    }

    const targetDevice = spotifyState.devices.find(
      (device) => device.id === deviceIdToActivate
    )
    if (targetDevice?.is_restricted) {
      this.logger.warn(
        `Cannot transfer playback to restricted device: ${targetDevice.name}`
      )
      return
    }

    const transferErrorMessage = targetDevice
      ? `Failed to switch playback to ${targetDevice.name}`
      : 'Failed to switch Spotify playback device'

    spotifyState.transferringDeviceId = deviceIdToActivate
    try {
      const shouldPlay = this.state.playback.isPlaying
      const result = await this.apiClient.transferPlaybackDevice(
        deviceIdToActivate,
        shouldPlay
      )
      if (!result) {
        this.logger.error(
          `Failed to transfer playback to device ${deviceIdToActivate}`
        )
        addNotification(transferErrorMessage, 'error')
        return
      }

      this.logger.log(`Playback device transferred to ${deviceIdToActivate}`)
      if (spotifyState.deviceId === deviceIdToActivate) {
        this.isPlayerActive = true
        await this.syncPlayerVolume()
      } else {
        this.isPlayerActive = false
        this.scheduleSync()
      }
      this.updatePolling()
      this.markDeviceActive(deviceIdToActivate)
    } catch (error) {
      this.logger.error(
        `Failed to transfer playback to device ${deviceIdToActivate}:`,
        error
      )
      addNotification(transferErrorMessage, 'error')
    } finally {
      spotifyState.transferringDeviceId = null
    }
  }

  async playItem(mediaItem: Playlist | Album | Track, context?: PlayContext) {
    this.logger.log('Playing item:', mediaItem.title, mediaItem)
    const targetDeviceId = this.getFallbackDeviceId()
    const playTarget =
      mediaItem.type === 'track' && context?.contextUri
        ? {
            context_uri: context.contextUri,
            offset: { uri: mediaItem.uri },
          }
        : mediaItem.uri

    if (targetDeviceId) {
      await this.apiClient.play(playTarget, targetDeviceId)
    } else {
      await this.apiClient.play(playTarget)
    }
    if (!this.isPlayerActive) {
      this.state.playback.isPlaying = true
      this.state.playback.position_ms = 0
      if (mediaItem.type === 'track') {
        this.state.playback.currentItem = mediaItem
        this.setupPlaybackLoop(0)
      }
      this.scheduleSync()
    }
  }

  async play() {
    this.logger.log('Resuming playback', {
      isPlayerActive: this.isPlayerActive,
    })
    if (this.isPlayerActive) {
      await this.playerService.resume()
    } else {
      const targetDeviceId = this.getFallbackDeviceId()
      if (targetDeviceId) {
        await this.apiClient.play(undefined, targetDeviceId)
      } else {
        await this.apiClient.play()
      }
      this.scheduleSync()
    }
    await super.play()
  }

  async pause() {
    this.logger.log('Pausing playback', { isPlayerActive: this.isPlayerActive })
    if (this.isPlayerActive) {
      await this.playerService.pause()
    } else {
      await this.apiClient.pause()
    }
    await super.pause()
  }

  async next() {
    if (this.isPlayerActive) {
      await this.playerService.nextTrack()
    } else {
      await this.apiClient.nextTrack()
      this.state.playback.position_ms = 0
      this.scheduleSync()
    }
  }

  async previous() {
    if (this.isPlayerActive) {
      await this.playerService.previousTrack()
    } else {
      await this.apiClient.previousTrack()
      this.state.playback.position_ms = 0
      this.scheduleSync()
    }
  }

  async setVolume(volume: number) {
    this.logger.log('Setting volume', volume)
    if (this.isPlayerActive) {
      await this.playerService.setVolume(volume)
    } else {
      await this.apiClient.setVolume(volume)
    }
    await super.setVolume(volume)
  }

  async seek(position: number) {
    this.logger.log('Seeking to position:', position, this.isPlayerActive)
    if (this.isPlayerActive) {
      await this.playerService.seek(position)
    } else {
      await this.apiClient.seek(position)
      // manually update state since we won't get a state change event
      this.state.playback.position_ms = position
      this.setupPlaybackLoop()
    }
    await super.seek(position)
  }

  trackEnded(): void {
    this.stopPlaybackLoop()
    this.scheduleSync()
  }

  async getPlaybackState(): Promise<PlaybackState> {
    this.logger.log('Retrieving Spotify playback state', {
      isPlayerActive: this.isPlayerActive,
    })
    if (this.isPlayerActive && this.playerService.hasPlayer()) {
      const playbackState = await this.playerService.getCurrentState()
      if (playbackState) {
        return convertPlayerState(playbackState, this.state.playback)
      }
      this.isPlayerActive = false
    }

    this.logger.log(
      'User is not playing music through the Web SDK, trying to retrieve from Web API'
    )
    const apiState = await this.apiClient.getPlaybackState()
    if (apiState) {
      const playbackState = convertApiPlaybackState(apiState)
      this.logger.log('Playback state retrieved from Web API', playbackState)
      return playbackState
    }

    throw new Error('No playback state available from Web API')
  }

  async syncState() {
    this.logger.log('Syncing Spotify state')
    const syncVersion = ++this.stateVersion
    const devicesPromise = this.refreshDevices()
    try {
      const handledByPlayer =
        this.isPlayerActive && this.playerService.hasPlayer()
          ? await this.syncFromPlayer(syncVersion)
          : false
      if (!handledByPlayer) {
        await this.syncFromApi(syncVersion)
      }
      this.updatePolling()
    } catch (error) {
      this.logger.warn('Failed to sync Spotify state', error)
    } finally {
      await devicesPromise
    }
  }

  private async syncFromPlayer(syncVersion: number): Promise<boolean> {
    const sdkState = await this.playerService.getCurrentState()
    if (syncVersion !== this.stateVersion) {
      return true
    }

    if (!sdkState) {
      this.isPlayerActive = false
      return false
    }

    this.state.playback = convertPlayerState(sdkState, this.state.playback)
    this.syncPlaybackLoop()
    return true
  }

  private async syncFromApi(syncVersion: number): Promise<void> {
    const apiState = await this.apiClient.getPlaybackState()
    if (syncVersion !== this.stateVersion) {
      return
    }

    if (!apiState) {
      this.isPlayerActive = false
      this.state.playback.isPlaying = false
      this.stopPlaybackLoop()
      return
    }

    const localActive = Boolean(
      spotifyState.deviceId && apiState.device?.id === spotifyState.deviceId
    )
    const wasActive = this.isPlayerActive
    this.isPlayerActive = localActive
    this.state.playback = convertApiPlaybackState(apiState)

    if (localActive && !wasActive) {
      await this.syncPlayerVolume()
    }
    this.syncPlaybackLoop()
  }

  async toggleShuffle(forceState?: boolean): Promise<void> {
    const newState =
      typeof forceState === 'boolean'
        ? forceState
        : !this.state.playback.shuffle
    this.logger.log('Toggling shuffle mode', { newState })
    await this.apiClient.toggleShuffle(newState)
    this.state.playback.shuffle = newState
    if (!this.isPlayerActive) {
      this.scheduleSync()
    }
  }
}
