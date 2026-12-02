<script lang="ts">
  interface Props {
    value: string | null
    unitLabel?: string
  }

  const { value, unitLabel = '' }: Props = $props()
</script>

<span
  class={[
    'font-sans',
    'relative inline-flex flex-col items-center justify-center text-white antialiased drop-shadow-lg text-shadow-lg/30',
    'before:absolute before:inset-[-0.1em] before:z-[-1] before:rounded-lg before:bg-black/10 before:blur-xl',
  ]}
>
  {#if value !== null}
    <span class="text-6xl leading-none font-normal tabular-nums sm:text-8xl">
      {value}
    </span>
    {#if unitLabel}
      <span
        class="mt-2 text-lg font-medium tracking-widest text-white/85 uppercase sm:text-2xl"
      >
        {unitLabel} to live
      </span>
    {/if}
  {:else}
    <span class="text-4xl leading-tight font-normal sm:text-6xl">
      Set birth date
    </span>
    <span class="mt-2 text-base font-medium text-white/80 sm:text-lg">
      Configure Time to Live in Settings
    </span>
  {/if}
</span>
