import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const SERVER_DIR = path.resolve(SRC_DIR, '..')

// Load app-level apps/server/.env without overriding existing process.env values.
dotenv.config({
  path: path.join(SERVER_DIR, '.env'),
  quiet: true,
})
