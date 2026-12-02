<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import Clock from '@/components/Clock.svelte'

  const { Story } = defineMeta({
    title: 'Atoms/Clock',
    component: Clock,
  })
</script>

<Story name="Default" args={{ clockMode: 'time' }} />

<Story name="Percentage" args={{ clockMode: 'percentage' }} />

<Story name="Analog" args={{ clockMode: 'analog' }} />

<Story
  name="Time to Live (Seconds)"
  args={{
    clockMode: 'ttl',
    ttlBirthDate: '1990-01-01',
    ttlLifeExpectancyYears: 80,
    ttlUnit: 'seconds',
  }}
/>

<Story
  name="Time to Live (Hours)"
  args={{
    clockMode: 'ttl',
    ttlBirthDate: '1990-01-01',
    ttlLifeExpectancyYears: 80,
    ttlUnit: 'hours',
  }}
/>

<Story
  name="Time to Live (Days)"
  args={{
    clockMode: 'ttl',
    ttlBirthDate: '1990-01-01',
    ttlLifeExpectancyYears: 80,
    ttlUnit: 'days',
  }}
/>

<Story
  name="Time to Live (Weeks)"
  args={{
    clockMode: 'ttl',
    ttlBirthDate: '1990-01-01',
    ttlLifeExpectancyYears: 80,
    ttlUnit: 'weeks',
  }}
/>

<Story
  name="Time to Live (Unconfigured)"
  args={{
    clockMode: 'ttl',
    ttlBirthDate: '',
  }}
/>
