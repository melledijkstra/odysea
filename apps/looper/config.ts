import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import dotenv from 'dotenv'
import yaml from 'js-yaml'
import {
  Logger,
  getErrorMessage,
  isRecord,
  nonEmptyString,
  parsePort,
  parseScopes,
} from '@melledijkstra/toolbox'
import { expandHomePath, resolveXdgDirs } from '@melledijkstra/toolbox/node'

const logger = new Logger('LooperConfig')

export type CredentialsSource = 'env' | 'app-env' | 'shared-secrets' | 'none'

export interface LooperPaths {
  configDir: string
  dataDir: string
  workflowsDir: string
  configFile: string | null
  appEnvFile: string
  sharedSecretsFile: string
  dbPath: string
  tokensPath: string
  logsDir: string
}

export interface LooperGoogleConfig {
  configured: boolean
  clientId: string | null
  clientSecret: string | undefined
  redirectUri: string
  scopes: string[]
  credentialsSource: CredentialsSource
}

export interface LooperConfig {
  port: number
  timezone: string | undefined
  paths: LooperPaths
  google: LooperGoogleConfig
}

export interface LoadConfigOptions {
  env?: NodeJS.ProcessEnv
  argv?: string[]
  homeDir?: string
  cwd?: string
}

interface RawGoogleConfigFile {
  redirectUri?: unknown
  scopes?: unknown
}

interface RawConfigFile {
  port?: unknown
  timezone?: unknown
  workflowsDir?: unknown
  dataDir?: unknown
  secretsFile?: unknown
  google?: unknown
}

const DEFAULT_PORT = 5050
const DEFAULT_GOOGLE_SCOPES = ['openid', 'profile', 'email']

function expandPath(rawPath: string, homeDir: string, baseDir: string): string {
  return path.resolve(baseDir, expandHomePath(rawPath, homeDir))
}

function parseNonEmptyScopes(value: unknown): string[] | undefined {
  const scopes = parseScopes(value)
  return scopes.length > 0 ? scopes : undefined
}

function readEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {}
  try {
    const content = fs.readFileSync(filePath, 'utf8')
    return dotenv.parse(content)
  } catch (error: unknown) {
    logger.error(
      `Failed to read env file ${filePath}: ${getErrorMessage(error)}`
    )
    return {}
  }
}

function findConfigFile(configDir: string): string | null {
  for (const filename of ['config.yaml', 'config.yml']) {
    const candidate = path.join(configDir, filename)
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

function readConfigFile(filePath: string | null): RawConfigFile {
  if (!filePath) return {}
  try {
    const content = fs.readFileSync(filePath, 'utf8')
    const parsed: unknown = yaml.load(content)
    if (parsed === null || parsed === undefined) return {}
    if (!isRecord(parsed)) {
      logger.error(`Invalid config file (expected YAML mapping): ${filePath}`)
      return {}
    }
    return parsed as RawConfigFile
  } catch (error: unknown) {
    logger.error(
      `Failed to parse config file ${filePath}: ${getErrorMessage(error)}`
    )
    return {}
  }
}

function readCliPort(argv: string[]): number | undefined {
  const cliPortIndex = argv.indexOf('--port')
  if (cliPortIndex === -1) return undefined
  return parsePort(argv[cliPortIndex + 1])
}

/**
 * Loads Looper configuration, paths, and layered secrets without mutating global state.
 *
 * Precedence (highest to lowest):
 * 1. CLI flags (`--port`) & process environment variables
 * 2. App-specific `.env` (`<configDir>/.env`)
 * 3. Shared Odysea secrets (`~/.config/odysea/secrets.env` or `ODYSEA_SECRETS_FILE`)
 * 4. Non-secret config file (`<configDir>/config.yaml`)
 * 5. Built-in defaults
 */
export function loadConfig(options: LoadConfigOptions = {}): LooperConfig {
  const env = options.env ?? process.env
  const argv = options.argv ?? process.argv
  const homeDir = options.homeDir ?? os.homedir()
  const cwd = options.cwd ?? process.cwd()

  const looperXdg = resolveXdgDirs('looper', env, homeDir)
  const odyseaXdg = resolveXdgDirs('odysea', env, homeDir)

  const looperConfigDirEnv = nonEmptyString(env['LOOPER_CONFIG_DIR'])
  const configDir = looperConfigDirEnv
    ? expandPath(looperConfigDirEnv, homeDir, cwd)
    : looperXdg.configDir

  const configFile = findConfigFile(configDir)
  const fileConfig = readConfigFile(configFile)

  const fileGoogle: RawGoogleConfigFile = isRecord(fileConfig.google)
    ? (fileConfig.google as RawGoogleConfigFile)
    : {}

  const looperDataDirEnv = nonEmptyString(env['LOOPER_DATA_DIR'])
  const fileDataDir = nonEmptyString(fileConfig.dataDir)
  const dataDir = looperDataDirEnv
    ? expandPath(looperDataDirEnv, homeDir, cwd)
    : fileDataDir
      ? expandPath(fileDataDir, homeDir, configDir)
      : looperXdg.dataDir

  const looperWorkflowsDirEnv = nonEmptyString(env['LOOPER_WORKFLOWS_DIR'])
  const fileWorkflowsDir = nonEmptyString(fileConfig.workflowsDir)
  const workflowsDir = looperWorkflowsDirEnv
    ? expandPath(looperWorkflowsDirEnv, homeDir, cwd)
    : fileWorkflowsDir
      ? expandPath(fileWorkflowsDir, homeDir, configDir)
      : path.join(configDir, 'workflows')

  const appEnvFile = path.join(configDir, '.env')
  const sharedSecretsFileEnv = nonEmptyString(env['ODYSEA_SECRETS_FILE'])
  const fileSecretsFile = nonEmptyString(fileConfig.secretsFile)
  const sharedSecretsFile = sharedSecretsFileEnv
    ? expandPath(sharedSecretsFileEnv, homeDir, cwd)
    : fileSecretsFile
      ? expandPath(fileSecretsFile, homeDir, configDir)
      : path.join(odyseaXdg.configDir, 'secrets.env')

  const appEnvVars = readEnvFile(appEnvFile)
  const sharedSecretsVars = readEnvFile(sharedSecretsFile)

  const resolveEnvVar = (
    key: string
  ): { value: string | undefined; source: CredentialsSource } => {
    const fromProcess = nonEmptyString(env[key])
    if (fromProcess !== undefined) {
      return { value: fromProcess, source: 'env' }
    }
    const fromAppEnv = nonEmptyString(appEnvVars[key])
    if (fromAppEnv !== undefined) {
      return { value: fromAppEnv, source: 'app-env' }
    }
    const fromShared = nonEmptyString(sharedSecretsVars[key])
    if (fromShared !== undefined) {
      return { value: fromShared, source: 'shared-secrets' }
    }
    return { value: undefined, source: 'none' }
  }

  const port =
    readCliPort(argv) ??
    parsePort(resolveEnvVar('PORT').value) ??
    parsePort(fileConfig.port) ??
    DEFAULT_PORT

  const timezone =
    resolveEnvVar('TZ').value ?? nonEmptyString(fileConfig.timezone)

  const clientIdResult = resolveEnvVar('GOOGLE_CLIENT_ID')
  const clientId = clientIdResult.value ?? null
  const clientSecret = resolveEnvVar('GOOGLE_CLIENT_SECRET').value
  const redirectUri =
    resolveEnvVar('GOOGLE_REDIRECT_URI').value ??
    nonEmptyString(fileGoogle.redirectUri) ??
    `http://localhost:${port}/oauth/callback`

  const scopes =
    parseNonEmptyScopes(resolveEnvVar('GOOGLE_SCOPES').value) ??
    parseNonEmptyScopes(fileGoogle.scopes) ??
    DEFAULT_GOOGLE_SCOPES

  return {
    port,
    timezone,
    paths: {
      configDir,
      dataDir,
      workflowsDir,
      configFile,
      appEnvFile,
      sharedSecretsFile,
      dbPath: path.join(dataDir, 'state.db'),
      tokensPath: path.join(dataDir, '.tokens.json'),
      logsDir: path.join(dataDir, 'logs'),
    },
    google: {
      configured: clientId !== null,
      clientId,
      clientSecret,
      redirectUri,
      scopes,
      credentialsSource: clientIdResult.source,
    },
  }
}

export const config: LooperConfig = loadConfig()
