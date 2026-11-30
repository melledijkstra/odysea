import * as ui from './index.ts'

describe('@melledijkstra/ui/svelte barrel', () => {
  it('exports all Svelte components', () => {
    const expectedComponents = [
      'Accordion',
      'AnalogClock',
      'AuthButton',
      'Button',
      'Card',
      'CircleCalendar',
      'ContextMenu',
      'DotCalendar',
      'DropdownMenu',
      'Icon',
      'IconButton',
      'IconGithub',
      'IconGoogle',
      'IconGoogleHealth',
      'IconSpotify',
      'IconUnsplash',
      'Input',
      'MenuButton',
      'Notification',
      'Panel',
      'PopPanel',
      'ScrollArea',
      'Select',
      'Spinner',
      'Status',
      'TagInput',
      'Toggle',
      'Tooltip',
      'Tracker',
    ] as const

    for (const name of expectedComponents) {
      expect(ui[name]).toBeDefined()
    }

    expect(ui.Tracker.Root).toBeDefined()
    expect(ui.Tracker.Metric).toBeDefined()
    expect(ui.Tracker.Title).toBeDefined()
    expect(ui.Tracker.IconTitle).toBeDefined()
    expect(ui.Tracker.Actions).toBeDefined()
    expect(ui.Tracker.Action.Item).toBeDefined()
  })
})
