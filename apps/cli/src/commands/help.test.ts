import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Command } from '../types'
import { createHelpCommand } from './help'
import { commands } from './index'

describe('createHelpCommand', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('prints all provided commands and exit instructions without circular dependency', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const sampleCommands: Command[] = [
      {
        name: 'alpha',
        description: 'Run alpha action',
        execute: vi.fn(),
      },
      {
        name: 'beta',
        description: 'Run beta action',
        execute: vi.fn(),
      },
    ]

    const help = createHelpCommand(() => sampleCommands)
    expect(help.name).toBe('help')
    expect(help.description).toBe('Show this help menu')

    help.execute([])

    expect(logSpy).toHaveBeenCalledWith('Available commands:')
    expect(logSpy).toHaveBeenCalledWith('  alpha    - Run alpha action')
    expect(logSpy).toHaveBeenCalledWith('  beta     - Run beta action')
    expect(logSpy).toHaveBeenCalledWith('  exit / quit - Exit the CLI')
  })
})

describe('commands registry', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers ping, status, and help commands', () => {
    expect(commands.map((c) => c.name)).toEqual(['ping', 'status', 'help'])
  })

  it('executes help command and lists all registered commands', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const help = commands.find((c) => c.name === 'help')
    expect(help).toBeDefined()

    help?.execute([])

    expect(logSpy).toHaveBeenCalledWith('Available commands:')
    expect(logSpy).toHaveBeenCalledWith('  ping     - Respond with pong')
    expect(logSpy).toHaveBeenCalledWith('  status   - Show the CLI status')
    expect(logSpy).toHaveBeenCalledWith('  help     - Show this help menu')
    expect(logSpy).toHaveBeenCalledWith('  exit / quit - Exit the CLI')
  })

  it('executes ping and status commands', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const ping = commands.find((c) => c.name === 'ping')
    const status = commands.find((c) => c.name === 'status')

    ping?.execute([])
    status?.execute([])

    expect(logSpy).toHaveBeenCalledWith('pong')
    expect(logSpy).toHaveBeenCalledWith('Status: CLI is active and ready.')
  })
})
