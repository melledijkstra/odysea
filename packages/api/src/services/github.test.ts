import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import type { AuthClient } from '@melledijkstra/auth'
import { GithubApiClient } from './github'
import type {
  GithubIssue,
  GithubSearchIssuesResponse,
} from '../definitions/github'
import { createMockResponse } from '../test-utils'

const SAMPLE_ISSUE: GithubIssue = {
  id: 101,
  number: 42,
  title: 'Fix weather panel layout',
  state: 'open',
  html_url: 'https://github.com/melledijkstra/odysea/issues/42',
  repository_url: 'https://api.github.com/repos/melledijkstra/odysea',
}

describe('GithubApiClient', () => {
  let fetchSpy: MockInstance
  let client: GithubApiClient

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    client = new GithubApiClient('ghp_test_token')

    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('supports AuthClient as constructor argument', async () => {
    const mockAuth = {
      getAuthToken: vi.fn().mockResolvedValue('oauth-gh-token'),
    } as unknown as AuthClient
    const authClient = new GithubApiClient(mockAuth)
    fetchSpy.mockResolvedValue(
      createMockResponse<GithubSearchIssuesResponse>({
        data: {
          total_count: 1,
          incomplete_results: false,
          items: [SAMPLE_ISSUE],
        },
      })
    )

    const issues = await authClient.searchIssues('is:issue is:open')
    expect(issues).toEqual([SAMPLE_ISSUE])
    expect(mockAuth.getAuthToken).toHaveBeenCalled()
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.github.com/search/issues?q=is%3Aissue+is%3Aopen&per_page=50',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer oauth-gh-token',
          accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        }),
      })
    )
  })

  describe('searchIssues', () => {
    it('returns matching issues with custom perPage', async () => {
      fetchSpy.mockResolvedValue(
        createMockResponse<GithubSearchIssuesResponse>({
          data: {
            total_count: 1,
            incomplete_results: false,
            items: [SAMPLE_ISSUE],
          },
        })
      )

      const issues = await client.searchIssues(
        'is:issue is:open assignee:@me',
        25
      )
      expect(issues).toEqual([SAMPLE_ISSUE])
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.github.com/search/issues?q=is%3Aissue+is%3Aopen+assignee%3A%40me&per_page=25',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer ghp_test_token',
            accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          }),
        })
      )
    })

    it('returns empty array when response is not ok', async () => {
      fetchSpy.mockResolvedValue(createMockResponse({ ok: false, status: 403 }))

      const issues = await client.searchIssues('is:issue')
      expect(issues).toEqual([])
    })

    it('returns empty array on network error', async () => {
      fetchSpy.mockRejectedValue(new Error('Network failure'))

      const issues = await client.searchIssues('is:issue')
      expect(issues).toEqual([])
    })
  })

  describe('updateIssue', () => {
    it('PATCHes issue with payload and returns updated issue', async () => {
      const updatedIssue: GithubIssue = {
        ...SAMPLE_ISSUE,
        state: 'closed',
        title: 'Updated title',
      }
      fetchSpy.mockResolvedValue(createMockResponse({ data: updatedIssue }))

      const result = await client.updateIssue('melledijkstra', 'odysea', 42, {
        state: 'closed',
        title: 'Updated title',
      })

      expect(result).toEqual(updatedIssue)
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.github.com/repos/melledijkstra/odysea/issues/42',
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            Authorization: 'Bearer ghp_test_token',
            accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ state: 'closed', title: 'Updated title' }),
        })
      )
    })

    it('returns undefined when API returns non-OK status', async () => {
      fetchSpy.mockResolvedValue(createMockResponse({ ok: false, status: 404 }))

      const result = await client.updateIssue('melledijkstra', 'odysea', 999, {
        state: 'closed',
      })
      expect(result).toBeUndefined()
    })

    it('returns undefined on network error', async () => {
      fetchSpy.mockRejectedValue(new Error('Request failed'))

      const result = await client.updateIssue('melledijkstra', 'odysea', 42, {
        title: 'Fail',
      })
      expect(result).toBeUndefined()
    })
  })
})
