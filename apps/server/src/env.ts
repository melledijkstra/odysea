import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const SERVER_DIR = path.resolve(SRC_DIR, '..')
const REPO_ROOT = path.resolve(SERVER_DIR, '..', '..')

// Load app-level .env first, then repo-root .env as fallback (matching
// raspberrypi webapp@.service EnvironmentFile). Existing process.env values
// are never overwritten.
dotenv.config({
  path: [path.join(SERVER_DIR, '.env'), path.join(REPO_ROOT, '.env')],
  quiet: true,
})
