import type { GithubIssue } from '@melledijkstra/api'

export const dummyGithubIssue: GithubIssue = {
  id: 101,
  number: 42,
  title: 'Example issue title',
  state: 'open',
  html_url: 'https://github.com/example-owner/example-repo/issues/42',
  repository_url: 'https://api.github.com/repos/example-owner/example-repo',
}

export const dummyClosedGithubIssue: GithubIssue = {
  ...dummyGithubIssue,
  state: 'closed',
}
