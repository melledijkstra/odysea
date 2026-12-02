import { GithubApiClient } from '@melledijkstra/api'
import type { AuthClient } from '@melledijkstra/auth'
import { Logger, type ILogger } from '@melledijkstra/toolbox'
import { authState } from '@/oauth2/auth.state.svelte'
import type { Task, TaskList } from '@/modules/tasks/types'
import type { TaskControllerInterface } from './TaskController.interface'
import { addNotification } from '@/stores/notifications.svelte'

type GithubIssueData = {
  owner: string
  repo: string
  number: number
}

export function githubDataFromId(id: string): GithubIssueData {
  const [owner, repo, numberStr] = id.split('/')
  return { owner, repo, number: parseInt(numberStr, 10) }
}

export function githubIdFromData(
  owner: string,
  repo: string,
  number: number
): string {
  return `${owner}/${repo}/${number}`
}

export class GithubTasksController implements TaskControllerInterface, ILogger {
  canCreateTask = false
  defaultListId = 'assigned'
  logger: Logger
  public readonly auth: AuthClient
  private readonly api: GithubApiClient

  private readonly TASK_LISTS: TaskList[] = [
    { id: 'assigned', title: 'Assigned to me' },
    { id: 'created', title: 'Created by me' },
    { id: 'mentioned', title: 'Mentioned' },
  ]

  constructor() {
    this.logger = new Logger('GithubTasksController')
    this.auth = authState.clients.github
    this.api = new GithubApiClient(this.auth)
  }

  async authenticate(): Promise<boolean> {
    return !!(await this.auth.getAuthToken(true))
  }

  async isAuthenticated(): Promise<boolean> {
    return await this.auth.isAuthenticated()
  }

  async initialize() {
    await this.isAuthenticated()
  }

  async isEnabled(): Promise<boolean> {
    const isAuthenticated = await this.isAuthenticated()
    return isAuthenticated
  }

  async getTaskLists(): Promise<TaskList[]> {
    return this.TASK_LISTS
  }

  async getTasks(taskListId?: string): Promise<Task[]> {
    let query = 'is:issue is:open archived:false'
    if (taskListId === 'assigned') {
      query += ' assignee:@me'
    } else if (taskListId === 'created') {
      query += ' author:@me'
    } else if (taskListId === 'mentioned') {
      query += ' mentions:@me'
    }

    try {
      const issues = await this.api.searchIssues(query, 50)

      return issues.map((issue) => {
        const repoUrlParts = issue.repository_url.split('/')
        const repo = repoUrlParts.pop()!
        const owner = repoUrlParts.pop()!
        const target = githubIdFromData(owner, repo, issue.number)
        return {
          id: target,
          title: issue.title,
          status: issue.state === 'open' ? 'needsAction' : 'completed',
          webViewLink: issue.html_url,
        }
      })
    } catch (error) {
      this.logger.error('Error fetching github issues', error)
      addNotification('Error fetching GitHub issues', 'error')
      return []
    }
  }

  async createTask(): Promise<boolean> {
    this.logger.warn('Creating GitHub issues is not supported yet')
    return false
  }

  async setTaskStatus(taskId: string, status: boolean): Promise<boolean> {
    const target = githubDataFromId(taskId)
    const updated = await this.api.updateIssue(
      target.owner,
      target.repo,
      target.number,
      { state: status ? 'closed' : 'open' }
    )
    if (!updated) {
      addNotification('Failed to update issue status', 'error')
      return false
    }
    return true
  }

  async updateTask(task: Task): Promise<boolean> {
    const target = githubDataFromId(task.id)
    const updated = await this.api.updateIssue(
      target.owner,
      target.repo,
      target.number,
      { title: task.title }
    )
    if (!updated) {
      addNotification('Failed to update issue', 'error')
      return false
    }
    return true
  }

  async deleteTask(taskId: string): Promise<boolean> {
    return this.setTaskStatus(taskId, true)
  }
}
