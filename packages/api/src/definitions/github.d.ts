export type GithubIssueState = 'open' | 'closed'

export type GithubIssueLabel = {
  id?: number
  name?: string
  color?: string
  description?: string | null
}

export type GithubIssue = {
  id: number
  number: number
  title: string
  state: GithubIssueState
  html_url: string
  repository_url: string
  body?: string | null
  labels?: GithubIssueLabel[]
  created_at?: string
  updated_at?: string
  closed_at?: string | null
}

export type GithubSearchIssuesResponse = {
  total_count: number
  incomplete_results: boolean
  items: GithubIssue[]
}

export type UpdateGithubIssuePayload = {
  title?: string
  body?: string | null
  state?: GithubIssueState
  state_reason?: 'completed' | 'not_planned' | 'reopened' | null
  labels?: string[]
  assignees?: string[]
}
