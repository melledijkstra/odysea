import { describe, expect, it } from 'vitest'
import { slugify } from '@melledijkstra/toolbox'

describe('scraper slugify integration', () => {
  it('slugifies article titles, pillars, and sections for file paths', () => {
    expect(slugify('BODY')).toBe('body')
    expect(slugify('Health & Fitness Basics')).toBe('health-fitness-basics')
    expect(slugify('  Nutrition: Café & Energy!  ')).toBe(
      'nutrition-cafe-energy'
    )
    expect(slugify('')).toBe('')
  })
})
