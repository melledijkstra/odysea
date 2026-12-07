import { Logger } from '@/logger'
import { spotifyState } from '@/modules/spotify/spotify.state.svelte'
import type { AuthClient } from '@melledijkstra/auth'
import { authState } from '@/oauth2/auth.state.svelte'
import type {
  Album,
  PageParams,
  PaginatedResult,
  PlayContext,
  PlaybackState,
  Playlist,
  Track,
} from 'MusicPlayer'
import type { ILogger } from '@melledijkstra/toolbox'
import { convertPlayerState } from '@/transforms/spotify'
import { BaseMusicController } from './BaseMusicController'
import { SpotifyPlayerService } from '@/services/SpotifyPlayerService'
import { SpotifyApiService } from '@/services/SpotifyApiService'
import { addNotification } from '@/stores/notifications.svelte'

export const RECONCILE_DELAY_MS = 400
export const POLL_INTERVAL_MS = 5000

export class SpotifyController extends BaseMusicController implements ILogger {
  logger: Logger = new Logger('SpotifyController')

  protected authClient: AuthClient = authState.clients.spotify
  protected playerService: SpotifyPlayerService
  protected apiService: SpotifyApiService

  private initialized: boolean = false
  public isPlayerActive: boolean = false
  private currentAuthState: boolean = false
  private isPanelOpen: boolean = false
  private stateVersion: number = 0
  private syncTimer?: ReturnType<typeof setTimeout>
  private pollTimer?: ReturnType<typeof setInterval>

  constructor(state: { playback: PlaybackState }) {
    super(state)
    this.apiService = new SpotifyApiService(this.authClient)
    this.playerService = new SpotifyPlayerService(
      this.authClient,
      this.state.playback.volume
    )

    this.playerService.setCallbacks({
      onStateChanged: (state) => this.playerStateChanged(state),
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
    return this.apiService.getPlaylistItems(playlist.id, options)
  }

  async getPlaylists(options?: PageParams): Promise<PaginatedResult<Playlist>> {
    return this.apiService.getPlaylists(options)
  }

  async switchRepeatMode(repeatMode: string | number): Promise<void> {
    const normalizedMode =
      repeatMode === 1 || repeatMode === 'track'
        ? 1
        : repeatMode === 2 || repeatMode === 'context'
          ? 2
          : 0
    await this.apiService.toggleRepeatMode(repeatMode)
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

    if (this.currentAuthState) {
      try {
        await this.playerService.initialize()
      } catch (err) {
        this.logger.error('Failed to initialize Spotify player:', err)
      }
      if (this.isPanelOpen) {
        this.syncState()
      }
      this.updatePolling()
    }
  }

  async handleAuthChange(isAuthenticated: boolean) {
    if (!this.initialized || this.currentAuthState === isAuthenticated) return
    this.currentAuthState = isAuthenticated

    this.logger.log('Spotify auth state changed reactively:', isAuthenticated)
    if (isAuthenticated) {
      if (!this.playerService.hasPlayer()) {
        try {
          await this.playerService.initialize()
        } catch (err) {
          this.logger.error(
            'Failed to initialize Spotify player after re-auth:',
            err
          )
        }
      }
      if (this.isPanelOpen) {
        this.syncState()
      }
      this.updatePolling()
    } else {
      this.stateVersion++
      this.isPlayerActive = false
      this.cancelScheduledSync()
      this.stopPolling()
      this.stopPlaybackLoop()
      this.playerService.disconnect()
      delete spotifyState.deviceId
      spotifyState.devices = []
      spotifyState.isLoadingDevices = false
      spotifyState.transferringDeviceId = null
    }
  }

  setPanelOpen(isOpen: boolean) {
    this.isPanelOpen = isOpen
    if (isOpen && this.currentAuthState) {
      this.syncState()
    }
    this.updatePolling()
  }

  destroy() {
    super.destroy()
    this.stateVersion++
    this.cancelScheduledSync()
    this.stopPolling()
    this.playerService.disconnect()
    this.isPlayerActive = false
    this.initialized = false
  }

  private scheduleSync(delayMs: number = RECONCILE_DELAY_MS) {
    this.cancelScheduledSync()
    this.syncTimer = setTimeout(() => {
      this.syncTimer = undefined
      this.syncState()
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
      this.isPanelOpen && this.currentAuthState && !this.isPlayerActive
    if (shouldPoll && this.pollTimer === undefined) {
      this.pollTimer = setInterval(() => {
        this.syncState()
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
      const availableDevices = await this.apiService.availableDevices()
      spotifyState.devices = availableDevices ?? []
    } catch (err) {
      this.logger.error('Failed to retrieve Spotify devices:', err)
    } finally {
      spotifyState.isLoadingDevices = false
    }
  }

  private handlePlayerReady(deviceId: string) {
    spotifyState.deviceId = deviceId
    this.syncPlayerVolume()
    this.refreshDevices()
  }

  private handlePlayerNotReady() {
    delete spotifyState.deviceId
    this.isPlayerActive = false
    this.updatePolling()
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

    if (!wasActive) {
      this.syncPlayerVolume()
    }

    if (state.paused) {
      this.stopPlaybackLoop()
    } else {
      this.setupPlaybackLoop(state.position)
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

    spotifyState.transferringDeviceId = deviceIdToActivate
    try {
      const shouldPlay = this.state.playback.isPlaying
      const result = await this.apiService.transferPlaybackDevice(
        deviceIdToActivate,
        shouldPlay
      )
      if (!result) {
        this.logger.error(
          `Failed to transfer playback to device ${deviceIdToActivate}`
        )
        addNotification(
          targetDevice
            ? `Failed to switch playback to ${targetDevice.name}`
            : 'Failed to switch Spotify playback device',
          'error'
        )
        return
      }

      this.logger.log(`Playback device transferred to ${deviceIdToActivate}`)
      if (spotifyState.deviceId === deviceIdToActivate) {
        this.isPlayerActive = true
        this.syncPlayerVolume()
      } else {
        this.isPlayerActive = false
        this.scheduleSync()
      }
      this.updatePolling()
      spotifyState.devices = spotifyState.devices.map((device) => ({
        ...device,
        is_active: device.id === deviceIdToActivate,
      }))
    } catch (error) {
      this.logger.error(
        `Failed to transfer playback to device ${deviceIdToActivate}:`,
        error
      )
      addNotification(
        targetDevice
          ? `Failed to switch playback to ${targetDevice.name}`
          : 'Failed to switch Spotify playback device',
        'error'
      )
    } finally {
      spotifyState.transferringDeviceId = null
    }
  }

  async playItem(mediaItem: Playlist | Album | Track, context?: PlayContext) {
    this.logger.log('Playing item:', mediaItem.title, mediaItem)
    const targetDeviceId = this.getFallbackDeviceId()
    if (mediaItem.type === 'track' && context?.contextUri) {
      const playOptions = {
        context_uri: context.contextUri,
        offset: { uri: mediaItem.uri },
      }
      if (targetDeviceId) {
        await this.apiService.play(playOptions, targetDeviceId)
      } else {
        await this.apiService.play(playOptions)
      }
    } else if (targetDeviceId) {
      await this.apiService.play(mediaItem.uri, targetDeviceId)
    } else {
      await this.apiService.play(mediaItem.uri)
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
        await this.apiService.play(undefined, targetDeviceId)
      } else {
        await this.apiService.play()
      }
    }
    await super.play()
  }

  async pause() {
    this.logger.log('Pausing playback', { isPlayerActive: this.isPlayerActive })
    if (this.isPlayerActive) {
      await this.playerService.pause()
    } else {
      await this.apiService.pause()
    }
    await super.pause()
  }

  async next() {
    if (this.isPlayerActive) {
      await this.playerService.nextTrack()
    } else {
      await this.apiService.nextTrack()
      this.state.playback.position_ms = 0
      this.scheduleSync()
    }
  }

  async previous() {
    if (this.isPlayerActive) {
      await this.playerService.previousTrack()
    } else {
      await this.apiService.previousTrack()
      this.state.playback.position_ms = 0
      this.scheduleSync()
    }
  }

  async setVolume(volume: number) {
    this.logger.log('Setting volume', volume)
    if (this.isPlayerActive) {
      await this.playerService.setVolume(volume)
    } else {
      await this.apiService.setVolume(volume)
    }
    await super.setVolume(volume)
  }

  async seek(position: number) {
    this.logger.log('Seeking to position:', position, this.isPlayerActive)
    if (this.isPlayerActive) {
      await this.playerService.seek(position)
    } else {
      await this.apiService.seek(position)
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
    const apiResult = await this.apiService.getPlaybackStateWithDevice()
    if (apiResult) {
      this.logger.log(
        'Playback state retrieved from Web API',
        apiResult.playbackState
      )
      return apiResult.playbackState
    } else {
      throw new Error('No playback state available from Web API')
    }
  }

  async syncState() {
    this.logger.log('Syncing Spotify state')
    const syncVersion = ++this.stateVersion
    const devicesPromise = this.refreshDevices()
    try {
      if (this.isPlayerActive && this.playerService.hasPlayer()) {
        const sdkState = await this.playerService.getCurrentState()
        if (syncVersion !== this.stateVersion) return
        if (sdkState) {
          this.state.playback = convertPlayerState(
            sdkState,
            this.state.playback
          )
          if (this.state.playback.isPlaying) {
            this.setupPlaybackLoop(this.state.playback.position_ms)
          } else {
            this.stopPlaybackLoop()
          }
          this.updatePolling()
          return
        }
        this.isPlayerActive = false
      }

      const apiResult = await this.apiService.getPlaybackStateWithDevice()
      if (syncVersion !== this.stateVersion) return
      if (apiResult) {
        const localActive = Boolean(
          spotifyState.deviceId && apiResult.deviceId === spotifyState.deviceId
        )
        const wasActive = this.isPlayerActive
        this.isPlayerActive = localActive
        this.state.playback = apiResult.playbackState
        if (localActive && !wasActive) {
          this.syncPlayerVolume()
        }
        if (apiResult.playbackState.isPlaying) {
          this.setupPlaybackLoop(apiResult.playbackState.position_ms)
        } else {
          this.stopPlaybackLoop()
        }
      } else {
        this.isPlayerActive = false
        this.state.playback.isPlaying = false
        this.stopPlaybackLoop()
      }
      this.updatePolling()
    } catch (error) {
      this.logger.warn('Failed to sync Spotify state', error)
    } finally {
      await devicesPromise
    }
  }

  async toggleShuffle(forceState?: boolean): Promise<void> {
    const newState =
      typeof forceState === 'boolean'
        ? forceState
        : !this.state.playback.shuffle
    this.logger.log('Toggling shuffle mode', { newState })
    await this.apiService.toggleShuffle(newState)
    this.state.playback.shuffle = newState
    if (!this.isPlayerActive) {
      this.scheduleSync()
    }
  }
}
