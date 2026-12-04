import { describe, expect, it } from 'vitest'
import { paginate, pageWindow } from './paginate'
import { paginateCases, pageWindowCases, range } from './fixtures/paginate.fixture'

describe('paginate', () => {
  it.each(paginateCases)('$name', ({ items, page, pageSize, expected }) => {
    expect(paginate(items, page, pageSize)).toEqual(expected)
  })
})

describe('pageWindow', () => {
  it.each(pageWindowCases)('$name', ({ page, pageCount, expected }) => {
    expect(pageWindow(page, pageCount)).toEqual(expected)
  })

  it('never exceeds 7 slots and always contains the current page', () => {
    for (const pageCount of range(1, 60)) {
      for (const page of range(1, pageCount)) {
        const slots = pageWindow(page, pageCount)
        expect(slots.length).toBeLessThanOrEqual(7)
        expect(slots).toContain(page)
      }
    }
  })
})
