import type { AccordionItemData } from '../svelte/Accordion.svelte'

export const accordionItemsFixture: AccordionItemData[] = [
  { id: 'first', title: 'First Item', content: 'First content' },
  { id: 'second', title: 'Second Item', content: 'Second content' },
  {
    id: 'disabled',
    title: 'Disabled Item',
    content: 'Disabled content',
    disabled: true,
  },
]
