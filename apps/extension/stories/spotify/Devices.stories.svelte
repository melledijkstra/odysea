<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import { fn } from 'storybook/test'
  import Devices from '@/components/musicplayer/Devices.svelte'
  import {
    devices,
    devicesWithRestricted,
    singleActiveDevice,
  } from '@/fixtures/spotify/devices'

  const { Story } = defineMeta({
    title: 'Spotify/Devices',
    component: Devices,
    parameters: {
      backgrounds: {
        default: 'dark',
      },
    },
    args: {
      playerDeviceId: devices[0]?.id,
      devices,
      onActivate: fn(),
      onRefresh: fn(),
      onOpenChange: fn(),
    },
  })
</script>

<Story name="Default" />

<Story
  name="Without active device"
  args={{
    playerDeviceId: undefined,
    devices: devices.map((device) => ({ ...device, is_active: false })),
  }}
/>

<Story
  name="Empty devices"
  args={{
    playerDeviceId: undefined,
    devices: [],
  }}
/>

<Story
  name="Loading devices"
  args={{
    playerDeviceId: undefined,
    devices: [],
    isLoading: true,
  }}
/>

<Story
  name="Single active device"
  args={{
    playerDeviceId: singleActiveDevice[0]?.id,
    devices: singleActiveDevice,
  }}
/>

<Story
  name="With restricted device"
  args={{
    playerDeviceId: devices[1]?.id,
    devices: devicesWithRestricted,
  }}
/>

<Story
  name="Transferring playback"
  args={{
    playerDeviceId: devices[1]?.id,
    devices,
    transferringDeviceId: devices[1]?.id,
  }}
/>

<Story
  name="With SDK Version"
  args={{
    devices,
    playerDeviceId: devices[0]?.id,
    sdkVersion: '4.32.2-fake23',
  }}
/>
