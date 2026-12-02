<script lang="ts" module>
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import {
    dummyTracksFixture,
    searchItemsFixture,
    type DummyTrackItem,
  } from '../src/fixtures/search-bar.ts'
  import { Icon, IconSpotify, SearchBar } from '../src/svelte'
  import { mdiMusicNote } from '@mdi/js'

  const { Story } = defineMeta({
    title: 'Components/SearchBar',
    component: SearchBar,
    tags: ['autodocs'],
    args: {
      placeholder: 'Search...',
      disabled: false,
      loading: false,
    },
  })
</script>

<script lang="ts">
  let interactiveQuery = $state('')
  let selectedLabel = $state<string | null>(null)

  const filteredItems = $derived(
    searchItemsFixture.filter((item) => {
      const q = interactiveQuery.trim().toLowerCase()
      if (!q) return true
      return (
        item.label.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false)
      )
    })
  )

  let spotifyQuery = $state('')
  let selectedTrack = $state<DummyTrackItem | null>(null)

  const filteredTracks = $derived(
    dummyTracksFixture.filter((track) => {
      const q = spotifyQuery.trim().toLowerCase()
      if (!q) return true
      return (
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.album.toLowerCase().includes(q)
      )
    })
  )
</script>

<Story name="Default">
  {#snippet template(args)}
    <div class="w-80">
      <SearchBar {...args} />
    </div>
  {/snippet}
</Story>

<Story
  name="With Shortcut Hint"
  args={{
    placeholder: 'Quick jump...',
    shortcut: 'k',
    shortcutMeta: true,
    shortcutLabel: '⌘K',
  }}
>
  {#snippet template(args)}
    <div class="w-80 space-y-2">
      <SearchBar {...args} />
      <p class="text-xs text-gray-500 dark:text-gray-400">
        Press Cmd/Ctrl + K to focus the search bar.
      </p>
    </div>
  {/snippet}
</Story>

<Story
  name="Loading"
  args={{
    value: 'solar',
    items: [],
    open: true,
    loading: true,
    loadingText: 'Searching catalog...',
  }}
>
  {#snippet template(args)}
    <div class="h-48 w-80">
      <SearchBar {...args} />
    </div>
  {/snippet}
</Story>

<Story
  name="Empty Results"
  args={{
    value: 'zzznomatch',
    items: [],
    open: true,
    emptyText: 'No results found for your query.',
  }}
>
  {#snippet template(args)}
    <div class="h-48 w-80">
      <SearchBar {...args} />
    </div>
  {/snippet}
</Story>

<Story name="Autocomplete Dropdown">
  {#snippet template()}
    <div class="h-64 w-80 space-y-2">
      <SearchBar
        bind:value={interactiveQuery}
        placeholder="Filter playlists..."
        shortcut="/"
        items={filteredItems}
        onselect={(item) => {
          selectedLabel = item.label
          interactiveQuery = item.label
        }}
      />
      {#if selectedLabel}
        <p class="text-xs text-gray-500 dark:text-gray-400">
          Selected: <span class="font-medium">{selectedLabel}</span>
        </p>
      {/if}
    </div>
  {/snippet}
</Story>

<Story name="Spotify Track Search">
  {#snippet template()}
    <div class="h-72 w-96 space-y-3">
      <div class="flex items-center gap-2 text-sm font-medium text-spotify">
        <IconSpotify size={18} />
        <span>Track Search</span>
      </div>
      <SearchBar
        bind:value={spotifyQuery}
        placeholder="Search tracks, artists, or albums..."
        shortcut="/"
        items={filteredTracks}
        getItemKey={(track) => track.id}
        getItemLabel={(track) => track.title}
        emptyText="No matching tracks found"
        onselect={(track) => {
          selectedTrack = track
          spotifyQuery = track.title
        }}
      >
        {#snippet itemSnippet({ item, active })}
          <div class="flex items-center gap-3">
            <div
              class={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                active
                  ? 'bg-spotify text-white'
                  : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
              ]}
            >
              <Icon path={mdiMusicNote} size={16} />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate font-medium">{item.title}</div>
              <div class="truncate text-xs text-gray-500 dark:text-gray-400">
                {item.artist} · {item.album}
              </div>
            </div>
            <span class="shrink-0 text-xs text-gray-400">{item.duration}</span>
          </div>
        {/snippet}
      </SearchBar>
      {#if selectedTrack}
        <p class="text-xs text-gray-500 dark:text-gray-400">
          Now playing: <span class="font-medium">{selectedTrack.title}</span> by
          {selectedTrack.artist}
        </p>
      {/if}
    </div>
  {/snippet}
</Story>
