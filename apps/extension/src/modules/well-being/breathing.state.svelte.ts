import { Timer, millisecondsToTime, minutes } from '@melledijkstra/toolbox'
import { settingsStore } from '@/settings/index.svelte'
import { resetTitle, setTitle } from '@/app-state.svelte'
import { Logger } from '@/logger'
import browser from 'webextension-polyfill'

export type BreathingPhase = 'inhale' | 'hold-in' | 'exhale' | 'hold-out'

export class BreathingState {
  private logger = new Logger('BreathingState')
  private timer: Timer

  active = $state(false)
  phase = $state<BreathingPhase>('inhale')
  remainingTime = $state(0)
  phaseSeconds = $state(0)

  // Derived phase helpers
  inhaling = $derived(this.phase === 'inhale')
  holdingIn = $derived(this.phase === 'hold-in')
  exhaling = $derived(this.phase === 'exhale')
  holdingOut = $derived(this.phase === 'hold-out')
  holding = $derived(this.phase === 'hold-in' || this.phase === 'hold-out')

  // Formatted time left
  timeLeft = $derived.by(() => {
    if (!this.active) {
      const durationMs = minutes(settingsStore.breathing?.durationMinutes ?? 5)
      return millisecondsToTime(durationMs)
    }
    return millisecondsToTime(this.remainingTime)
  })

  // Phase display label
  phaseLabel = $derived.by(() => {
    switch (this.phase) {
      case 'inhale':
        return 'Inhale'
      case 'hold-in':
      case 'hold-out':
        return 'Hold'
      case 'exhale':
        return 'Exhale'
    }
  })

  // Current phase duration in seconds
  currentPhaseDuration = $derived.by(() => {
    const config = settingsStore.breathing
    if (!config) return 1
    switch (this.phase) {
      case 'inhale':
        return config.inhaleSeconds || 5
      case 'hold-in':
        return config.holdSeconds || 0
      case 'exhale':
        return config.exhaleSeconds || 7
      case 'hold-out':
        return config.holdOutSeconds || 0
    }
  })

  constructor() {
    const durationMs = minutes(settingsStore.breathing?.durationMinutes ?? 5)
    this.timer = new Timer({
      duration: durationMs,
    })
    this.timer.on('tick', this.onTick)
    this.timer.on('complete', this.onComplete)
  }

  private onTick = (remainingTime: number) => {
    this.remainingTime = remainingTime
    this.phaseSeconds++

    this.logger.log('tick', {
      phase: this.phase,
      phaseSeconds: this.phaseSeconds,
      remainingTime,
    })

    const targetDuration = this.currentPhaseDuration
    if (this.phaseSeconds >= targetDuration) {
      this.nextPhase()
    } else {
      this.updateTitle()
    }
  }

  private nextPhase() {
    const config = settingsStore.breathing
    const holdSeconds = config?.holdSeconds ?? 0
    const holdOutSeconds = config?.holdOutSeconds ?? 0

    if (this.phase === 'inhale') {
      this.phase = holdSeconds > 0 ? 'hold-in' : 'exhale'
    } else if (this.phase === 'hold-in') {
      this.phase = 'exhale'
    } else if (this.phase === 'exhale') {
      this.phase = holdOutSeconds > 0 ? 'hold-out' : 'inhale'
    } else if (this.phase === 'hold-out') {
      this.phase = 'inhale'
    }

    this.phaseSeconds = 0
    this.playPhaseChime()
    this.updateTitle()
  }

  private updateTitle() {
    if (this.active) {
      setTitle(`${this.timeLeft} - ${this.phaseLabel}`)
    }
  }

  private audioContext?: AudioContext

  private getAudioContext(): AudioContext | null {
    if (this.audioContext && this.audioContext.state !== 'closed') {
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch((error) => {
          this.logger.warn('Failed to resume audio context', error)
        })
      }
      return this.audioContext
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return null

    this.audioContext = new AudioCtx()
    return this.audioContext
  }

  private playPhaseChime() {
    if (!settingsStore.breathing?.soundOn) return
    try {
      const ctx = this.getAudioContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      let freq = 520
      if (this.phase === 'inhale') {
        freq = 440
      } else if (this.phase === 'exhale') {
        freq = 330
      }
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(0.04, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.5)
    } catch (error) {
      // Audio context might be restricted before interaction or unsupported in test
      this.logger.warn('Audio context error', error)
    }
  }

  private playCompleteSound() {
    if (!settingsStore.breathing?.soundOn) return
    try {
      if (typeof Audio !== 'undefined') {
        const url = browser.runtime?.getURL
          ? browser.runtime.getURL('audio/happy-bell.wav')
          : '/audio/happy-bell.wav'
        const audio = new Audio(url)
        audio.play().catch((error) => {
          this.logger.warn('Audio playback error', error)
        })
      }
    } catch (error) {
      this.logger.warn('Audio playback error', error)
    }
  }

  start() {
    const durationMs = minutes(settingsStore.breathing?.durationMinutes ?? 5)
    this.timer.setDuration(durationMs)
    this.active = true
    this.phase = 'inhale'
    this.phaseSeconds = 0
    this.remainingTime = durationMs
    this.updateTitle()
    this.timer.start()
  }

  stop() {
    this.active = false
    this.phase = 'inhale'
    this.phaseSeconds = 0
    this.timer.stop()
    const durationMs = minutes(settingsStore.breathing?.durationMinutes ?? 5)
    this.remainingTime = durationMs
    resetTitle()
  }

  toggle() {
    if (this.active) {
      this.stop()
    } else {
      this.start()
    }
  }

  private onComplete = () => {
    this.playCompleteSound()
    this.stop()
  }

  destroy() {
    this.timer.stop()
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch((error) => {
        this.logger.warn('Failed to close audio context', error)
      })
    }
    this.audioContext = undefined
    resetTitle()
  }
}

export const breathingState = new BreathingState()
