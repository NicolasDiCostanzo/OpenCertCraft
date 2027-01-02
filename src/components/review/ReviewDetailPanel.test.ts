import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { texts } from '../../texts/en'
import { buildExplainUrl } from '../../utils/explainPrompt'
import {
  correctSingle,
  emptySelection,
  singleQuestion,
  wrongSingle,
} from '../../utils/fixtures/explainPrompt.fixture'
import type { QuestionAnswer } from '../../types'
import ReviewDetailPanel from './ReviewDetailPanel.vue'

const CERT_NAME = 'AWS SAA'

const mountPanel = (answer: QuestionAnswer | null) =>
  mount(ReviewDetailPanel, {
    props: { question: singleQuestion, answer, themeGroups: [], flagged: false, certName: CERT_NAME },
  })

describe('ReviewDetailPanel explain link', () => {
  it.each([
    { label: 'unanswered', answer: null },
    { label: 'wrong', answer: wrongSingle },
    { label: 'correct', answer: correctSingle },
  ])('links to the built explain URL for a $label question', ({ answer }) => {
    const wrapper = mountPanel(answer)

    const link = wrapper.find('a[href^="https://chatgpt.com/"]')

    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe(buildExplainUrl(singleQuestion, answer, CERT_NAME))
  })

  it.each([
    { label: 'unanswered', answer: null, shown: true },
    { label: 'wrong', answer: wrongSingle, shown: true },
    { label: 'correct', answer: correctSingle, shown: false },
  ])('correct answer visibility for a $label question: $shown', ({ answer, shown }) => {
    expect(mountPanel(answer).text().includes(texts.correctAnswer)).toBe(shown)
  })

  it('shows an empty selection like an unanswered question', () => {
    expect(mountPanel(emptySelection).text()).toBe(mountPanel(null).text())
  })
})
