import path from 'node:path'
import {
  DEFAULT_DB_FILENAME,
  DEFAULT_HOST,
  resolveDatabasePath,
  resolveHost,
} from './config.ts'

describe('server config', () => {
  const homeDir = '/home/testuser'

  describe('resolveDatabasePath', () => {
    it('defaults to ~/data/odysea/odysea.db for raspberrypi backup compatibility', () => {
      expect(resolveDatabasePath({}, homeDir)).toBe(
        path.join(homeDir, 'data', 'odysea', DEFAULT_DB_FILENAME)
      )
    })

    it('uses DATA_DIR when set (expanding leading ~)', () => {
      expect(
        resolveDatabasePath({ DATA_DIR: '/var/data/odysea' }, homeDir)
      ).toBe(path.join('/var/data/odysea', DEFAULT_DB_FILENAME))
      expect(resolveDatabasePath({ DATA_DIR: '~/custom-data' }, homeDir)).toBe(
        path.join(homeDir, 'custom-data', DEFAULT_DB_FILENAME)
      )
    })

    it('prefers DATABASE_PATH over DATA_DIR', () => {
      expect(
        resolveDatabasePath(
          {
            DATA_DIR: '/var/data/odysea',
            DATABASE_PATH: '~/dbs/custom.sqlite',
          },
          homeDir
        )
      ).toBe(path.join(homeDir, 'dbs', 'custom.sqlite'))
    })

    it('rejects :memory: for DATABASE_PATH', () => {
      expect(() =>
        resolveDatabasePath({ DATABASE_PATH: ':memory:' }, homeDir)
      ).toThrow(/not supported/)
    })

    it('ignores blank environment values', () => {
      expect(
        resolveDatabasePath({ DATA_DIR: '   ', DATABASE_PATH: '' }, homeDir)
      ).toBe(path.join(homeDir, 'data', 'odysea', DEFAULT_DB_FILENAME))
    })
  })

  describe('resolveHost', () => {
    it('defaults to 127.0.0.1 when HOST is unset or blank', () => {
      expect(resolveHost({})).toBe(DEFAULT_HOST)
      expect(resolveHost({ HOST: '   ' })).toBe(DEFAULT_HOST)
    })

    it('returns trimmed HOST when set', () => {
      expect(resolveHost({ HOST: ' 0.0.0.0 ' })).toBe('0.0.0.0')
    })
  })
})
