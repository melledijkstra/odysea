import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { nonEmptyString } from '@melledijkstra/toolbox'
import { expandHomePath } from '@melledijkstra/toolbox/node'

export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_PORT = 3000
export const DEFAULT_DB_FILENAME = 'odysea.db'

/**
 * Resolves the SQLite database path with the following precedence:
 * 1. `DATABASE_PATH` (explicit file path; `:memory:` is rejected)
 * 2. `DATA_DIR` (`<DATA_DIR>/odysea.db`, injected by raspberrypi `webapp@.service`)
 * 3. `~/data/odysea/odysea.db` (default compatible with raspberrypi weekly backups)
 */
export function resolveDatabasePath(
  env: NodeJS.ProcessEnv = process.env,
  homeDir: string = os.homedir()
): string {
  const explicitPath = nonEmptyString(env['DATABASE_PATH'])
  if (explicitPath) {
    if (explicitPath === ':memory:') {
      throw new Error(
        'DATABASE_PATH=":memory:" is not supported for server runtime or migrations; specify a file path instead.'
      )
    }
    return path.resolve(expandHomePath(explicitPath, homeDir))
  }

  const dataDir = nonEmptyString(env['DATA_DIR'])
  const resolvedDataDir = dataDir
    ? path.resolve(expandHomePath(dataDir, homeDir))
    : path.join(homeDir, 'data', 'odysea')

  return path.join(resolvedDataDir, DEFAULT_DB_FILENAME)
}

export function resolveHost(env: NodeJS.ProcessEnv = process.env): string {
  return nonEmptyString(env['HOST']) ?? DEFAULT_HOST
}

export function ensureDatabaseDir(dbPath: string): void {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
}
