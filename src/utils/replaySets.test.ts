import { describe, expect, it } from 'vitest'
import { replayQuestions, replaySetCases } from './fixtures/replaySets.fixture'
import { buildReplaySets, unionReplaySets } from './replaySets'

const ids = (questions: { id: string }[]) => questions.map((q) => q.id)

describe('buildReplaySets', () => {
  it.each(replaySetCases)('$name', ({ entry, wrong, flagged }) => {
    const sets = buildReplaySets(entry, replayQuestions)

    expect(ids(sets.wrong)).toEqual(wrong)
    expect(ids(sets.flagged)).toEqual(flagged)
  })
})

describe('unionReplaySets', () => {
  it('returns each question once when it is both wrong and flagged', () => {
    const [q1, q2, q3] = replayQuestions

    expect(ids(unionReplaySets({ wrong: [q1, q2], flagged: [q2, q3] }))).toEqual(['q1', 'q2', 'q3'])
  })
})
