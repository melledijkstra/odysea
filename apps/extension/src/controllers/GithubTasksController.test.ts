import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GithubApiClient } from '@melledijkstra/api'
import {
  GithubTasksController,
  githubDataFromId,
  githubIdFromData,
} from './GithubTasksController'
import { dummyClosedGithubIssue, dummyGithubIssue } from '@/fixtures/github'

vi.mock('@melledijkstra/extension')

describe('GithubTasksController', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('GithubIssueTarget', () => {
    it('should correctly parse issue target from string', () => {
      const target = githubDataFromId('example-owner/example-repo/1337')
      expect(target.owner).toBe('example-owner')
      expect(target.repo).toBe('example-repo')
      expect(target.number).toBe(1337)
    })

    it('should correctly stringify to ID', () => {
      const target = githubIdFromData('example-owner', 'example-repo', 1337)
      expect(target).toBe('example-owner/example-repo/1337')
    })
  })

  describe('Capabilities', () => {
    it('should declare correct capabilities', () => {
      const controller = new GithubTasksController()
      expect(controller.canCreateTask).toBe(false)
      expect(controller.defaultListId).toBe('assigned')
    })
  })

  describe('GithubApiClient integration', () => {
    it('fetches and maps issues via GithubApiClient.searchIssues', async () => {
      const searchSpy = vi
        .spyOn(GithubApiClient.prototype, 'searchIssues')
        .mockResolvedValue([dummyGithubIssue])

      const controller = new GithubTasksController()
      const tasks = await controller.getTasks('assigned')

      expect(searchSpy).toHaveBeenCalledWith(
        'is:issue is:open archived:false assignee:@me',
        50
      )
      expect(tasks).toEqual([
        {
          id: 'example-owner/example-repo/42',
          title: dummyGithubIssue.title,
          status: 'needsAction',
          webViewLink: dummyGithubIssue.html_url,
        },
      ])
    })

    it('updates issue state via GithubApiClient.updateIssue', async () => {
      const updateSpy = vi
        .spyOn(GithubApiClient.prototype, 'updateIssue')
        .mockResolvedValue(dummyClosedGithubIssue)

      const controller = new GithubTasksController()
      const ok = await controller.setTaskStatus(
        'example-owner/example-repo/42',
        true
      )

      expect(ok).toBe(true)
      expect(updateSpy).toHaveBeenCalledWith(
        'example-owner',
        'example-repo',
        42,
        { state: 'closed' }
      )
    })

    it('returns false when updateIssue returns undefined', async () => {
      vi.spyOn(GithubApiClient.prototype, 'updateIssue').mockResolvedValue(
        undefined
      )

      const controller = new GithubTasksController()
      const ok = await controller.updateTask({
        id: 'example-owner/example-repo/42',
        title: 'Updated title',
        status: 'needsAction',
      })

      expect(ok).toBe(false)
    })
  })
})
