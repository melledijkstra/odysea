import type { Command } from '../types'

export function createHelpCommand(
  getCommands: () => readonly Command[]
): Command {
  return {
    name: 'help',
    description: 'Show this help menu',
    execute() {
      console.log('Available commands:')
      for (const cmd of getCommands()) {
        console.log(`  ${cmd.name.padEnd(8)} - ${cmd.description}`)
      }
      console.log('  exit / quit - Exit the CLI')
    },
  }
}
