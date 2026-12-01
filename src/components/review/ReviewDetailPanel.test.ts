import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { buildExplainUrl } from '../../utils/explainPrompt'
import {
  correctSingle,
  singleQuestion,
  wrongSingle,
} from '../../utils/fixtures/explainPrompt.fixture'
import ReviewDetailPanel from './ReviewDetailPanel.vue'

const CERT_NAME = 'AWS SAA'

describe('ReviewDetailPanel explain link', () => {
  it.each([
    { label: 'unanswered', answer: null },
    { label: 'wrong', answer: wrongSingle },
    { label: 'correct', answer: correctSingle },
  ])('links to the built explain URL for a $label question', ({ answer }) => {
    const wrapper = mount(ReviewDetailPanel, {
      props: { question: singleQuestion, answer, themeGroups: [], flagged: false, certName: CERT_NAME },
    })

    const link = wrapper.find('a[href^="https://chatgpt.com/"]')

    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe(buildExplainUrl(singleQuestion, answer, CERT_NAME))
  })
})
