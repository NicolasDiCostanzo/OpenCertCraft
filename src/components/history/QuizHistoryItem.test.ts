import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { texts } from '../../texts/en'
import type { QuizHistoryEntry } from '../../types'
import { hiddenDurationCases, shownDurationCases } from './fixtures/historyItem.fixture'
import QuizHistoryItem from './QuizHistoryItem.vue'

function makeEntry(overrides: Partial<QuizHistoryEntry> = {}): QuizHistoryEntry {
  return {
    id: 'DVA-C02-1',
    certCode: 'DVA-C02',
    mode: 'exam',
    startedAt: Date.now(),
    finishedAt: Date.now() + 5 * 60_000,
    questionIds: [],
    answers: {},
    flags: [],
    result: { percentCorrect: 80, passed: true, timesCorrect: 8, totalAnswered: 10 },
    ...overrides,
  }
}

describe('QuizHistoryItem', () => {
  it('shows the completion duration when the timestamps are usable', () => {
    const wrapper = mount(QuizHistoryItem, { props: { entry: makeEntry() } })
    expect(wrapper.text()).toContain(texts.completedIn('5 min'))
  })

  it.each(shownDurationCases)('shows durationMs instead of the span when $label', ({ entry, expected }) => {
    const wrapper = mount(QuizHistoryItem, { props: { entry: makeEntry(entry) } })
    expect(wrapper.text()).toContain(texts.completedIn(expected))
  })

  it.each(hiddenDurationCases)('hides the completion duration when $label', ({ entry }) => {
    const wrapper = mount(QuizHistoryItem, { props: { entry: makeEntry(entry) } })
    expect(wrapper.find('.entry-duration').exists()).toBe(false)
  })

  it.each([1, 5, 30])('shows the question count from result.totalAnswered: %i', (totalAnswered) => {
    const wrapper = mount(QuizHistoryItem, {
      props: { entry: makeEntry({ result: { percentCorrect: 0, passed: false, timesCorrect: 0, totalAnswered } }) },
    })
    expect(wrapper.text()).toContain(texts.questionsCount(totalAnswered))
  })

  it('hides the completion duration when the timestamps are inconsistent', () => {
    const wrapper = mount(QuizHistoryItem, {
      props: { entry: makeEntry({ startedAt: 2000, finishedAt: 1000 }) },
    })
    expect(wrapper.find('.entry-duration').exists()).toBe(false)
  })

  it('names the selection checkbox after the entry details it sits next to', () => {
    const wrapper = mount(QuizHistoryItem, {
      props: {
        entry: makeEntry({
          mode: 'preparation',
          result: { percentCorrect: 67, passed: false, timesCorrect: 2, totalAnswered: 3 },
        }),
        selecting: true,
      },
    })

    const labelId = wrapper.get('input.entry-select').attributes('aria-labelledby')
    const label = wrapper.get(`[id="${labelId}"]`)

    expect(label.text()).toContain(texts.questionsCount(3))
    expect(label.text()).toContain('67%')
  })

  it('emits requestDelete with the entry id', async () => {
    const wrapper = mount(QuizHistoryItem, { props: { entry: makeEntry() } })
    await wrapper.find('.btn--danger').trigger('click')
    expect(wrapper.emitted('requestDelete')).toEqual([['DVA-C02-1']])
  })
})
