<script lang="ts">
  import type { Device } from '@melledijkstra/api'
  import { Icon } from '@melledijkstra/ui/svelte'
  import { mdiCheck, mdiLoading, mdiLock, mdiRefresh } from '@mdi/js'
  import { DropdownMenu } from 'bits-ui'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getDeviceIconPath } from './deviceIcons'

  type DevicesProps = {
    devices: Device[]
    onActivate: (deviceId: string) => void
    onRefresh?: () => void
    onOpenChange?: (open: boolean) => void
    isLoading?: boolean
    transferringDeviceId?: string | null
    playerDeviceId?: string
    sdkVersion?: string
    class?: HTMLAttributes<HTMLDivElement>['class']
  }

  const {
    playerDeviceId,
    devices,
    onActivate,
    onRefresh,
    onOpenChange,
    isLoading = false,
    transferringDeviceId = null,
    sdkVersion,
    ...props
  }: DevicesProps = $props()

  const activeDevice = $derived(devices.find((device) => device.is_active))
  const otherDevices = $derived(devices.filter((device) => !device.is_active))
  const isActiveDevice = $derived(
    Boolean(playerDeviceId && playerDeviceId === activeDevice?.id)
  )
  const transferringDevice = $derived(
    transferringDeviceId
      ? devices.find((device) => device.id === transferringDeviceId)
      : undefined
  )

  function handleRefreshClick(event: MouseEvent) {
    event.stopPropagation()
    onRefresh?.()
  }
</script>

{#snippet icon(type: Device['type'])}
  <Icon path={getDeviceIconPath(type)} size={12} />
{/snippet}

{#snippet device(device: Device)}
  <div class="flex flex-row items-center gap-1">
    {@render icon(device.type)}
    <span class="text-xs">{device.name}</span>
  </div>
{/snippet}

<div
  class={[
    'relative flex justify-between gap-1 py-1 px-2 w-full text-white rounded-b',
    'text-xs',
    'transition-colors duration-1000',
    isActiveDevice ? 'bg-green-700' : 'transparent',
    props.class,
  ]}
>
  {#if sdkVersion}
    <p class="">v{sdkVersion}</p>
  {/if}
  <DropdownMenu.Root {onOpenChange}>
    <DropdownMenu.Trigger
      class="hover:underline cursor-pointer flex items-center gap-1"
    >
      {#if transferringDeviceId}
        <Icon path={mdiLoading} size={12} class="animate-spin" />
        <span class="text-xs">
          {transferringDevice
            ? `Switching to ${transferringDevice.name}...`
            : 'Switching device...'}
        </span>
      {:else if activeDevice}
        {@render device(activeDevice)}
      {:else}
        Select Device
      {/if}
    </DropdownMenu.Trigger>

    <!-- Device Selection Dropdown -->
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        class="z-50 flex flex-col gap-1 p-2 min-w-48 bg-black/90 rounded text-white shadow-md"
      >
        <DropdownMenu.Arrow class="text-black/90" />
        <div
          class="flex items-center justify-between gap-2 px-1 pb-1 border-b border-white/15"
        >
          <span class="text-[11px] font-semibold uppercase text-white/70">
            Devices
          </span>
          {#if onRefresh}
            <button
              type="button"
              onclick={handleRefreshClick}
              disabled={isLoading}
              aria-label="Refresh devices"
              title="Refresh devices"
              class="p-0.5 rounded text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer disabled:cursor-wait"
            >
              <Icon
                path={mdiRefresh}
                size={14}
                class={isLoading ? 'animate-spin' : ''}
              />
            </button>
          {/if}
        </div>

        {#if devices.length === 0}
          <p class="px-1 py-1.5 text-xs text-white/60">
            {#if isLoading}
              Searching for devices...
            {:else}
              No devices found — open Spotify on a device
            {/if}
          </p>
        {:else}
          {#if activeDevice}
            <div
              class="flex flex-row items-center justify-between gap-2 px-1 py-1 rounded text-xs text-green-400"
              data-testid="active-device-row"
            >
              <div class="flex flex-row items-center gap-1.5">
                {@render icon(activeDevice.type)}
                <span>{activeDevice.name}</span>
              </div>
              <span class="flex items-center gap-0.5 text-[10px] uppercase">
                <Icon path={mdiCheck} size={12} />
                Active
              </span>
            </div>
          {/if}

          {#if otherDevices.length > 0}
            {#each otherDevices as otherDevice (otherDevice.id)}
              <DropdownMenu.Item
                disabled={otherDevice.is_restricted ||
                  Boolean(transferringDeviceId)}
                onSelect={() => {
                  if (!otherDevice.is_restricted && !transferringDeviceId) {
                    onActivate(otherDevice.id)
                  }
                }}
                closeOnSelect
                class={[
                  'text-xs flex flex-row justify-between gap-2 p-1 rounded items-center',
                  otherDevice.is_restricted
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer focus:bg-green-800',
                ]}
              >
                <div class="flex flex-row items-center gap-1.5">
                  {@render icon(otherDevice.type)}
                  <span>{otherDevice.name}</span>
                </div>
                {#if transferringDeviceId === otherDevice.id}
                  <Icon path={mdiLoading} size={12} class="animate-spin" />
                {:else if otherDevice.is_restricted}
                  <span
                    class="flex items-center gap-0.5 text-[10px] text-white/60"
                    title="This device cannot be controlled via Spotify Connect"
                  >
                    <Icon path={mdiLock} size={11} />
                    Restricted
                  </span>
                {/if}
              </DropdownMenu.Item>
            {/each}
          {:else}
            <p class="px-1 py-1 text-xs text-white/60">
              No other devices available
            </p>
          {/if}
        {/if}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
</div>
