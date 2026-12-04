import browser from 'webextension-polyfill'
import type { BackgroundService } from '@/services/types'
import { Logger } from '@/logger'
import {
  getPomodoroState,
  pomodoroComplete,
  startPomodoro,
  stateUpdate,
  stopPomodoro,
  switchMode,
} from '@/modules/focus/messages'
import { Timer, minutes } from '@melledijkstra/toolbox'
import type { Mode, PomodoroState } from '@/modules/focus/types'

const bgLogger = new Logger('FocusService')

const WORK_DURATION = minutes(25)
// break duration defaults to five minutes
const BREAK_DURATION = minutes(5)

const browserAction = browser.action ?? browser.browserAction

export class FocusService implements BackgroundService {
  private readonly state: PomodoroState = {
    isRunning: false,
    mode: 'work',
    duration: WORK_DURATION,
    timeRemaining: WORK_DURATION,
  }

  private readonly timer: Timer
  private unsubscribers: Array<() => void> = []

  constructor() {
    this.initialize()
    this.timer = new Timer({
      duration: this.state.duration,
      onTick: this.onTick.bind(this),
      onComplete: this.onComplete.bind(this),
    })
  }

  initialize() {
    bgLogger.log('Pomodoro service initialized')
    this.wireEvents()
  }

  wireEvents(): void {
    this.unsubscribers.push(
      startPomodoro.on(() => this.startPomodoro()),
      stopPomodoro.on(() => this.stopPomodoro()),
      getPomodoroState.on(() => this.getPomodoroState()),
      switchMode.on((mode) => this.switchMode(mode))
    )
  }

  destroy(): void {
    this.timer.stop()
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe()
    }
    this.unsubscribers = []
  }

  onTick(remainingTime: number) {
    const currentMin = Math.floor(this.state.timeRemaining / minutes(1))
    const newMin = Math.floor(remainingTime / minutes(1))
    // update when minutes pass, or when we are under one minute
    if (currentMin !== newMin || newMin < 1) {
      const badgeText =
        newMin < 1
          ? this.timer.formatRemainingSeconds()
          : this.timer.formatRemainingMinutes()
      browserAction.setBadgeText({ text: badgeText })
    }
    this.state.timeRemaining = remainingTime
    this.sendUpdate()
  }

  onComplete() {
    bgLogger.log('Pomodoro completed in background service')
    browserAction.setBadgeText({ text: null })
    browser.notifications.create('pomodoroDone', {
      type: 'basic',
      title: `Pomodoro Done (${this.state.mode})`,
      message: `Pomodoro timer done for: ${this.state.mode}`,
      iconUrl: browser.runtime.getURL('icons/bell.png'),
    })
    pomodoroComplete.send()
    this.state.isRunning = false
    this.switchMode(this.state.mode === 'work' ? 'break' : 'work')
  }

  sendUpdate() {
    stateUpdate.send(this.state)
  }

  startPomodoro() {
    bgLogger.log('Pomodoro started in background service')
    bgLogger.log(browser.action, browser.browserAction)
    browserAction.setBadgeText({
      text: this.timer.formatRemainingMinutes(),
    })
    this.timer.start()
    this.state.isRunning = true
    this.sendUpdate()
  }

  stopPomodoro() {
    bgLogger.log('Pomodoro stopped in background service')
    this.timer.stop()
    this.state.isRunning = false
    this.state.timeRemaining = this.state.duration
    browserAction.setBadgeText({ text: null })
    this.sendUpdate()
  }

  switchMode(mode: Mode) {
    bgLogger.log(`Pomodoro mode switched in background service: ${mode}`)
    this.state.mode = mode
    const duration = mode === 'break' ? BREAK_DURATION : WORK_DURATION
    this.timer.setDuration(duration)
    this.state.isRunning = false
    browserAction.setBadgeText({ text: null })
    this.state.duration = duration
    this.state.timeRemaining = duration
    this.sendUpdate()
    return true
  }

  getPomodoroState(): PomodoroState {
    return this.state
  }
}
