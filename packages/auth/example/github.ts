interface GithubUserResponse {
  name: string | null
  html_url: string
  public_repos: number
}

const accessToken = process.env.GITHUB_PAT

if (!accessToken) {
  console.error('GITHUB_PAT environment variable is required')
  process.exit(1)
}

const response = await fetch('https://api.github.com/user', {
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${accessToken}`,
  },
})

if (!response.ok) {
  console.error(`GitHub API error: ${response.status} ${response.statusText}`)
  process.exit(1)
}

const { name, html_url, public_repos } =
  (await response.json()) as GithubUserResponse

const sanitize = (value: string | null): string =>
  (value ?? 'N/A').replace(/[\r\n]/g, '')

console.log(
  `Name: ${sanitize(name)}, Profile URL: ${sanitize(html_url)}, Public Repositories: ${Number(public_repos)}`
)

export {}
