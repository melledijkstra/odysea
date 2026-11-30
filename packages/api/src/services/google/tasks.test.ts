import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type MockInstance,
} from 'vitest'
import { GoogleTasksApiClient } from './tasks'
import type { Task, TaskList } from '../../definitions/google'
import { createMockResponse } from '../../test-utils'

describe('GoogleTasksApiClient', () => {
  let fetchSpy: MockInstance
  let client: GoogleTasksApiClient

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch')
    client = new GoogleTasksApiClient('tasks-token')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches task lists', async () => {
    const lists: TaskList[] = [
      {
        kind: 'tasks#taskList',
        id: 'list-1',
        title: 'My Tasks',
        updated: '2026-01-01T00:00:00Z',
      },
    ]
    fetchSpy.mockResolvedValue(createMockResponse({ data: { items: lists } }))

    const result = await client.getTaskLists()
    expect(result).toEqual(lists)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer tasks-token',
        }),
      })
    )
  })

  it('fetches tasks with showCompleted=false by default', async () => {
    const tasks: Task[] = [
      { id: 't1', title: 'Buy milk', status: 'needsAction' },
    ]
    fetchSpy.mockResolvedValue(createMockResponse({ data: { items: tasks } }))

    const result = await client.fetchTasks()
    expect(result).toEqual(tasks)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=false',
      expect.anything()
    )
  })

  it('creates a task with Content-Type: application/json header', async () => {
    const created: Task = { id: 't2', title: 'New task', status: 'needsAction' }
    fetchSpy.mockResolvedValue(createMockResponse({ data: created }))

    const result = await client.createTask('New task', 'list-1')
    expect(result).toEqual(created)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://tasks.googleapis.com/tasks/v1/lists/list-1/tasks',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer tasks-token',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ title: 'New task' }),
      })
    )
  })

  it('deletes a task and returns true on success, false on error', async () => {
    fetchSpy.mockResolvedValue(createMockResponse({ status: 204 }))
    expect(await client.deleteTask('t1')).toBe(true)

    fetchSpy.mockRejectedValue(new Error('Delete failed'))
    expect(await client.deleteTask('t1')).toBe(false)
  })
})
