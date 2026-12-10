<script lang="ts">
  import type { Task } from '@/modules/tasks/types'
  import { ContextMenu, DropdownMenu, Icon } from '@melledijkstra/ui/svelte'
  import { mdiDotsVertical, mdiOpenInNew } from '@mdi/js'

  export type TaskItemProps = {
    open?: boolean
    task: Task
    onToggleTask: (taskId: string, status: boolean) => void
    onRemoveTask: (taskId: string) => void
    onSaveEdit: (task: Task) => void
  }

  const {
    open = $bindable(false),
    task,
    onToggleTask,
    onRemoveTask,
    onSaveEdit,
  }: TaskItemProps = $props()

  const menuItems = [
    { label: 'Edit', onSelect: () => (editMode = true) },
    { label: 'Delete', onSelect: () => onRemoveTask(task.id) },
  ]

  let editingTitle = $derived(task.title)
  let editMode = $state(false)
</script>

<ContextMenu items={menuItems} {open}>
  <div
    class="relative flex items-center gap-1 text-sm text-gray-900 hover:bg-gray-200/70 focus-within:bg-gray-200/70 dark:text-white dark:hover:bg-gray-800 dark:focus-within:bg-gray-800 group/task rounded-md p-1"
  >
    <input
      type="checkbox"
      class="mr-1 self-start translate-y-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden rounded-sm"
      title="Toggle task completion"
      aria-label={`Toggle task completion for ${task.title}`}
      onchange={(e) =>
        onToggleTask(task.id, (e.target as HTMLInputElement).checked)}
      checked={task.status === 'completed'}
    />
    {#if editMode}
      <input
        {@attach (node) => node.focus()}
        class="flex-1 bg-transparent border-b border-gray-400 text-gray-900 dark:border-gray-600 dark:text-white"
        title="Press Enter to save, Escape to cancel"
        aria-label="Edit task title"
        bind:value={editingTitle}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            onSaveEdit({ ...task, title: editingTitle })
            editMode = false
          } else if (e.key === 'Escape') {
            editMode = false
            e.stopPropagation()
          }
        }}
      />
    {:else}
      <button
        class="flex-1 text-left leading-[1em] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden rounded-sm"
        title="Double-click to edit"
        aria-label={`Edit task: ${task.title}`}
        ondblclick={() => (editMode = true)}
      >
        {task.title}
      </button>
    {/if}
    {#if task.webViewLink}
      <a
        href={task.webViewLink}
        target="_blank"
        rel="noopener noreferrer"
        class="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white ml-auto opacity-0 group-hover/task:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden rounded-sm p-1 transition-opacity"
        title="Open link"
      >
        <Icon path={mdiOpenInNew} size={16} />
      </a>
    {/if}
    <DropdownMenu
      items={menuItems}
      triggerProps={{
        class:
          'text-gray-500 hover:text-gray-900 bg-gray-200/80 dark:text-gray-400 dark:hover:text-white dark:bg-gray-800 rounded-full ml-auto p-1 opacity-0 group-hover/task:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-hidden transition-opacity',
        title: 'Task options',
        'aria-label': `Task options for ${task.title}`,
      }}
    >
      <Icon path={mdiDotsVertical} size={16} />
    </DropdownMenu>
  </div>
</ContextMenu>
