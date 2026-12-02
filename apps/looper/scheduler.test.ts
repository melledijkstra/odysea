import { afterEach, describe, expect, it, vi } from 'vitest'
import { CronTriggerManager } from './scheduler.js'
import { mockCronWorkflow, mockWebhookWorkflow } from './fixtures/actions.js'

vi.mock('./database.js', () => ({
  getLastExecutedTimestamp: vi.fn().mockReturnValue(Date.now()),
  updateLastExecutedTimestamp: vi.fn(),
}))

describe('CronTriggerManager', () => {
  const manager = new CronTriggerManager('UTC')

  afterEach(() => {
    manager.stopAll()
  })

  it('returns next run time string for a registered cron workflow', () => {
    manager.register(mockCronWorkflow, async () => {})

    const nextRun = manager.getNextRunTime(mockCronWorkflow)
    expect(nextRun).not.toBeNull()
    expect(Number.isNaN(Date.parse(nextRun!))).toBe(false)
  })

  it('returns null for unregistered or non-cron workflows', () => {
    expect(manager.getNextRunTime(mockCronWorkflow)).toBeNull()
    expect(manager.getNextRunTime(mockWebhookWorkflow)).toBeNull()
  })
})
