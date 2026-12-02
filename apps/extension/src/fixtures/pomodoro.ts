import type { PomodoroState } from '@/modules/focus/types'

export const WORK_DURATION_MS = 25 * 60 * 1000
export const BREAK_DURATION_MS = 5 * 60 * 1000

export const IDLE_WORK_POMODORO_STATE: PomodoroState = {
  mode: 'work',
  isRunning: false,
  duration: WORK_DURATION_MS,
  timeRemaining: WORK_DURATION_MS,
}

export const RUNNING_WORK_POMODORO_STATE: PomodoroState = {
  mode: 'work',
  isRunning: true,
  duration: WORK_DURATION_MS,
  timeRemaining: (18 * 60 + 42) * 1000,
}

export const BREAK_POMODORO_STATE: PomodoroState = {
  mode: 'break',
  isRunning: true,
  duration: BREAK_DURATION_MS,
  timeRemaining: (3 * 60 + 15) * 1000,
}

export const IDLE_BREAK_POMODORO_STATE: PomodoroState = {
  mode: 'break',
  isRunning: false,
  duration: BREAK_DURATION_MS,
  timeRemaining: BREAK_DURATION_MS,
}

export const SAMPLE_CITY = 'Metropolis'
