import { describe, expect, it } from 'vitest'
import {
  invalidMergeCases,
  makeMergeEntry,
  mergeCases,
  mergeExam,
  mergeQuestions,
  overlapCases,
} from './fixtures/historyEntries.fixture'
import { countOverlappingQuestions, InvalidMergeSourcesError, mergeHistoryEntries } from './mergeHistory'

describe('mergeHistoryEntries', () => {
  it.each(mergeCases)('$name', ({ entries, expected }) => {
    expect(mergeHistoryEntries(entries, mergeQuestions, mergeExam, 'merged')).toMatchObject(expected)
  })

  it.each(invalidMergeCases)('throws when $name', ({ entries }) => {
    expect(() => mergeHistoryEntries(entries, mergeQuestions, mergeExam, 'merged')).toThrow(InvalidMergeSourcesError)
  })

  it('returns a preparation entry with the given id and the cert code of the sources', () => {
    const merged = mergeHistoryEntries(
      [makeMergeEntry('a', 0, 1000, { q1: [true, 500] }), makeMergeEntry('b', 2000, 3000, { q2: [true, 2500] })],
      mergeQuestions,
      mergeExam,
      'merged',
    )

    expect(merged).toMatchObject({ id: 'merged', certCode: 'DVA-C02', mode: 'preparation' })
  })
})

describe('countOverlappingQuestions', () => {
  it.each(overlapCases)('$name', ({ entries, expected }) => {
    expect(countOverlappingQuestions(entries)).toBe(expected)
  })
})
