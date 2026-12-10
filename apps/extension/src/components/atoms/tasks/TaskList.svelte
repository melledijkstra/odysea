<script lang="ts">
  import type { Task } from '@/modules/tasks/types'
  import TaskItem from './TaskItem.svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { Spinner } from '@melledijkstra/ui/svelte'

  export type TaskListProps = {
    tasks: Task[]
    onSaveEdit: (task: Task) => void
    onRemoveTask: (taskId: string) => void
    onToggleTask: (taskId: string, status: boolean) => void
    isLoading?: boolean
  } & HTMLAttributes<HTMLUListElement>

  const {
    tasks,
    onSaveEdit,
    onRemoveTask,
    onToggleTask,
    isLoading,
    ...props
  }: TaskListProps = $props()
</script>

{#if isLoading}
  <div class="flex justify-center p-4">
    <Spinner class="text-gray-500 dark:text-gray-400" />
  </div>
{:else if tasks.length === 0}
  <div class="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
    ✨ Add a task to get started ✨
  </div>
{:else}
  <ul {...props}>
    {#each tasks as task (task.id)}
      <li>
        <TaskItem {task} {onToggleTask} {onRemoveTask} {onSaveEdit} />
      </li>
    {/each}
  </ul>
{/if}
