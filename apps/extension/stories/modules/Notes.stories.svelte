<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import NotesPanelContent from '@/modules/notes/NotesPanelContent.svelte'
  import { MANY_SAMPLE_NOTES, SAMPLE_NOTES } from '@/fixtures/notes'
  import { Panel } from '@melledijkstra/ui/svelte'
  import type { ComponentProps } from 'svelte'

  type NotesPanelContentProps = ComponentProps<typeof NotesPanelContent>

  const { Story } = defineMeta({
    title: 'Atoms/Notes',
    render: template,
    component: NotesPanelContent,
    args: {
      notes: SAMPLE_NOTES,
      onCreateNote: (draft) => ({
        id: Date.now(),
        ...draft,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      onUpdateNote: () => {},
      onDeleteNote: () => {},
    },
  })
</script>

{#snippet template(args: NotesPanelContentProps)}
  <Panel size="large" nopadding>
    <NotesPanelContent {...args} />
  </Panel>
{/snippet}

<Story name="Default" />

<Story
  name="No notes"
  args={{
    notes: [],
  }}
/>

<Story
  name="Many notes"
  args={{
    notes: MANY_SAMPLE_NOTES,
  }}
/>
