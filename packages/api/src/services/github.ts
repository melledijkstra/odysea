import { TokenBaseClient, type AuthOrToken } from '../tokenbaseclient'
import type {
  GithubIssue,
  GithubSearchIssuesResponse,
  UpdateGithubIssuePayload,
} from '../definitions/github'

const BASE_URL = 'https://api.github.com'
const GITHUB_ACCEPT_HEADER = 'application/vnd.github+json'
const GITHUB_API_VERSION = '2022-11-28'

export class GithubApiClient extends TokenBaseClient {
  constructor(auth: AuthOrToken) {
    super(BASE_URL, auth)
  }

  async _getHeaders(): Promise<HeadersInit> {
    const baseHeaders = await super._getHeaders()
    return {
      ...baseHeaders,
      accept: GITHUB_ACCEPT_HEADER,
      'X-GitHub-Api-Version': GITHUB_API_VERSION,
    }
  }

  async searchIssues(
    query: string,
    perPage: number = 50
  ): Promise<GithubIssue[]> {
    const queryParams = new URLSearchParams({
      q: query,
      per_page: String(perPage),
    })
    const response = await this.safeRequest<GithubSearchIssuesResponse>(
      '/search/issues',
      undefined,
      queryParams
    )
    return response?.items ?? []
  }

  async updateIssue(
    owner: string,
    repo: string,
    issueNumber: number,
    payload: UpdateGithubIssuePayload
  ): Promise<GithubIssue | undefined> {
    return this.safeRequest<GithubIssue>(
      `/repos/${owner}/${repo}/issues/${issueNumber}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    )
  }
}
