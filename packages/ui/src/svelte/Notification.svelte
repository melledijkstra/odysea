<script lang="ts">
  import { fade } from 'svelte/transition'
  import {
    mdiCheckCircleOutline,
    mdiClose,
    mdiCloseCircleOutline,
    mdiInformationOutline,
  } from '@mdi/js'
  import Icon from './Icon.svelte'

  export type NotificationItem = {
    id: string
    message: string
    type: 'info' | 'success' | 'error'
    title?: string
    icon?: string
    duration?: number
  }

  export type NotificationProps = Omit<NotificationItem, 'id'> & {
    id?: string
    onDismiss?: () => void
  }

  const { message, type, title, icon, onDismiss, duration }: NotificationProps =
    $props()

  const notificationTypeConfig: Record<
    NotificationItem['type'],
    { icon: string; iconClass: string; barClass: string }
  > = {
    info: {
      icon: mdiInformationOutline,
      iconClass: 'text-blue-600',
      barClass: 'bg-blue-600',
    },
    success: {
      icon: mdiCheckCircleOutline,
      iconClass: 'text-green-600',
      barClass: 'bg-green-600',
    },
    error: {
      icon: mdiCloseCircleOutline,
      iconClass: 'text-red-600',
      barClass: 'bg-red-600',
    },
  }

  const typeConfig = $derived(notificationTypeConfig[type])
  const finalIcon = $derived(icon ?? typeConfig.icon)
</script>

<div
  transition:fade
  role="alert"
  class="relative rounded-md border border-gray-300 bg-white p-4 shadow-sm max-w-md dark:border-gray-600 dark:bg-gray-800"
>
  <div class="flex items-start gap-4">
    <Icon path={finalIcon} size={24} class={typeConfig.iconClass} />
    <div class="flex-1">
      {#if title}
        <strong class="font-medium text-gray-900 dark:text-white">
          {title}
        </strong>
      {/if}
      {#if message}
        <p
          class="mt-0.5 text-sm text-gray-700 dark:text-gray-200 wrap-break-word"
        >
          {message}
        </p>
      {/if}
    </div>

    <button
      class={[
        '-m-3 rounded-full p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 cursor-pointer',
        'dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200',
      ]}
      type="button"
      aria-label="Dismiss notification"
      onclick={onDismiss}
    >
      <span class="sr-only">Dismiss popup</span>
      <Icon path={mdiClose} size={24} />
    </button>

    {#if duration}
      <hr
        class={[
          'h-1 animate-progress border-none p-0 m-0 outline-none',
          'absolute bottom-0 left-0',
          typeConfig.barClass,
        ]}
        style="--progress-duration: {duration}ms"
      />
    {/if}
  </div>
</div>
