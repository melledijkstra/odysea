<script lang="ts">
  interface Props {
    value: string
  }

  const { value }: Props = $props()
</script>

<span
  class={[
    'font-sans',
    'time text-10xl relative inline-block empty:min-h-32 text-white antialiased drop-shadow-lg text-shadow-lg/30',
    // creates a shadow behind the text
    'before:absolute before:inset-[-0.05em] before:z-[-1] before:rounded-lg before:bg-black/10 before:blur-xl',
  ]}
>
  {value}
</span>
