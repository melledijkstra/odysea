<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import PopupView from '@/components/PopupView.svelte'
  import {
    BREAK_POMODORO_STATE,
    IDLE_WORK_POMODORO_STATE,
    RUNNING_WORK_POMODORO_STATE,
    SAMPLE_CITY,
  } from '@/fixtures/pomodoro'

  const { Story } = defineMeta({
    title: 'Popup/PopupView',
    component: PopupView,
    args: {
      appMode: 'default',
      pomodoroState: IDLE_WORK_POMODORO_STATE,
      city: SAMPLE_CITY,
      onStartPomodoro: () => {},
      onStopPomodoro: () => {},
      onSwitchPomodoroMode: () => {},
      onChangeAppMode: () => {},
      onOpenNewTab: () => {},
    },
  })
</script>

{#snippet template(args: Parameters<typeof PopupView>[1])}
  <div
    class="inline-block rounded-2xl overflow-hidden shadow-2xl border border-white/10"
  >
    <PopupView {...args} />
  </div>
{/snippet}

<Story
  name="Loading"
  args={{
    pomodoroState: undefined,
  }}
  {template}
/>

<Story name="Idle" {template} />

<Story
  name="Running Work Session"
  args={{
    pomodoroState: RUNNING_WORK_POMODORO_STATE,
  }}
  {template}
/>

<Story
  name="Break Mode"
  args={{
    pomodoroState: BREAK_POMODORO_STATE,
  }}
  {template}
/>

<Story
  name="Focus App Mode"
  args={{
    appMode: 'focus',
    pomodoroState: RUNNING_WORK_POMODORO_STATE,
  }}
  {template}
/>

<Story
  name="Breathing App Mode"
  args={{
    appMode: 'breathing',
    city: undefined,
    pomodoroState: IDLE_WORK_POMODORO_STATE,
  }}
  {template}
/>
