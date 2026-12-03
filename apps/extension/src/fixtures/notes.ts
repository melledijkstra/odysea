import type { Note } from '@/db/notes'

const BASE_NOW = new Date('2026-05-15T14:30:00.000Z')

export const SAMPLE_NOTES: Note[] = [
  {
    id: 1,
    title: 'Weekly sprint ideas',
    text: 'Focus on finishing the dashboard polish and reviewing open pull requests.\n\n- Clean up sidebar spacing\n- Add keyboard shortcuts\n- Update documentation',
    createdAt: new Date(BASE_NOW.getTime() - 2 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 30 * 60 * 1000),
  },
  {
    id: 2,
    title: 'Grocery list',
    text: 'Oat milk, sourdough bread, avocados, cherry tomatoes, coffee beans, dark chocolate.',
    createdAt: new Date(BASE_NOW.getTime() - 26 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 24 * 60 * 60 * 1000),
  },
  {
    id: 3,
    title: 'Book recommendations',
    text: 'A Philosophy of Software Design\nDesigning Data-Intensive Applications\nThe Pragmatic Programmer',
    createdAt: new Date(BASE_NOW.getTime() - 5 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 4 * 24 * 60 * 60 * 1000),
  },
]

export const MANY_SAMPLE_NOTES: Note[] = [
  ...SAMPLE_NOTES,
  {
    id: 4,
    title: 'Weekend trip checklist',
    text: 'Charger, jacket, sunglasses, reusable water bottle, headphones.',
    createdAt: new Date(BASE_NOW.getTime() - 7 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 6 * 24 * 60 * 60 * 1000),
  },
  {
    id: 5,
    title: '',
    text: 'Quick untitled reminder to renew the domain before the end of the month.\nCheck DNS records too.',
    createdAt: new Date(BASE_NOW.getTime() - 10 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 9 * 24 * 60 * 60 * 1000),
  },
  {
    id: 6,
    title: 'Recipe: Garlic pasta',
    text: 'Boil spaghetti al dente. Saute sliced garlic and chili flakes in olive oil. Toss with pasta water and parsley.',
    createdAt: new Date(BASE_NOW.getTime() - 14 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 12 * 24 * 60 * 60 * 1000),
  },
  {
    id: 7,
    title: 'Meeting notes - Design sync',
    text: 'Agreed on consistent panel padding and subtle translucent borders across all popup modules.',
    createdAt: new Date(BASE_NOW.getTime() - 20 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(BASE_NOW.getTime() - 18 * 24 * 60 * 60 * 1000),
  },
]
