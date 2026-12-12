import { describe, expect, it } from 'vitest'
import { clampCount } from './clampCount'

describe('clampCount', () => {
  it.each([
    { value: 'all' as const, max: 5, expected: 'all' },
    { value: 3, max: 5, expected: 3 },
    { value: 1, max: 1, expected: 1 },
    { value: 9, max: 5, expected: 5 },
    { value: 0, max: 5, expected: 1 },
    { value: -2, max: 5, expected: 1 },
    { value: 2.9, max: 5, expected: 2 },
    { value: Number.NaN, max: 5, expected: 1 },
    { value: 3, max: 0, expected: 'all' },
    { value: 'all' as const, max: 0, expected: 'all' },
  ])('clamps $value against a max of $max to $expected', ({ value, max, expected }) => {
    expect(clampCount(value, max)).toBe(expected)
  })
})
