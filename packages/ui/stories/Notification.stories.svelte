<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import { mdiWifiOff } from '@mdi/js'
  import Notification, {
    type NotificationItem,
  } from '@/svelte/Notification.svelte'

  const notification: NotificationItem = {
    id: '1',
    message: 'This is a notification',
    type: 'info',
  }

  const { Story } = defineMeta({
    title: 'Atoms/Notification',
    component: Notification,
    args: {
      ...notification,
    },
  })
</script>

<Story name="Default" args={{ ...notification }} />

<Story
  name="Success"
  args={{ message: 'Successfully added a new task', type: 'success' }}
/>

<Story
  name="Error"
  args={{ message: 'An error occurred while adding a new task', type: 'error' }}
/>

<Story name="With Title" args={{ title: 'Notification Title' }} />

<Story
  name="Custom Icon"
  args={{
    title: 'You are offline',
    message: 'Please check your internet connection and try again.',
    type: 'error',
    icon: mdiWifiOff,
  }}
/>

<Story
  name="With Duration (Info)"
  args={{
    duration: 3000,
    message: 'This notification will disappear in 3 seconds',
  }}
/>

<Story
  name="With Duration (Success)"
  args={{
    duration: 5000,
    type: 'success',
    message: 'This notification will disappear in 5 seconds',
  }}
/>
