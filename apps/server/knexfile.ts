import 'dotenv/config'
import type { Knex } from 'knex'
import { ensureDatabaseDir, resolveDatabasePath } from './src/config.ts'

const dbPath = resolveDatabasePath()
ensureDatabaseDir(dbPath)

const config = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: dbPath,
    },
    useNullAsDefault: true,
  },
} satisfies Record<string, Knex.Config>

export default config
