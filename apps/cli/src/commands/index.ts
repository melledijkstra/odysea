import type { Command } from '../types'
import { pingCommand } from './ping'
import { statusCommand } from './status'
import { createHelpCommand } from './help'

export const helpCommand: Command = createHelpCommand(() => commands)
export const commands: Command[] = [pingCommand, statusCommand, helpCommand]
