import type { GithubIssue } from '../definitions/github'

export const GITHUB_ISSUE_FIXTURE: GithubIssue = {
  id: 101,
  number: 42,
  title: 'Example issue title',
  state: 'open',
  html_url: 'https://github.com/octocat/example-repo/issues/42',
  repository_url: 'https://api.github.com/repos/octocat/example-repo',
}
