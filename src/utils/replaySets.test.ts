import { describe, expect, it } from 'vitest'
import { answer, makeReplayEntry, replayQuestions, replaySetCases } from './fixtures/replaySets.fixture'
import { buildReplaySets, unionReplaySets } from './replaySets'

const ids = (questions: { id: string }[]) => questions.map((q) => q.id)

describe('buildReplaySets', () => {
  it.each(replaySetCases)('$name', ({ entry, flaggedIds, wrong, flagged }) => {
    const sets = buildReplaySets(entry, replayQuestions, flaggedIds)

    expect(ids(sets.wrong)).toEqual(wrong)
    expect(ids(sets.flagged)).toEqual(flagged)
  })
})

describe('buildReplaySets with live flags', () => {
  it('flagged follows the live flags, not the flags saved with the entry', () => {
    const entry = makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }, ['q2'])

    expect(ids(buildReplaySets(entry, replayQuestions, ['q1']).flagged)).toEqual(['q1'])
  })
})

describe('unionReplaySets', () => {
  it('returns each question once when it is both wrong and flagged', () => {
    const [q1, q2, q3] = replayQuestions

    expect(ids(unionReplaySets({ wrong: [q1, q2], flagged: [q2, q3] }))).toEqual(['q1', 'q2', 'q3'])
  })
})
