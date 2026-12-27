import { describe, expect, it } from 'vitest'
import { buildExplainUrl } from './explainPrompt'
import {
  correctSingle,
  emptySelection,
  multiQuestion,
  singleQuestion,
  wrongMulti,
  wrongSingle,
} from './fixtures/explainPrompt.fixture'

const URL_PREFIX = 'https://chatgpt.com/?q='

const promptOf = (...args: Parameters<typeof buildExplainUrl>): string =>
  decodeURIComponent(buildExplainUrl(...args).slice(URL_PREFIX.length))

const sectionHeadings = (prompt: string): string[] =>
  prompt.match(/^### \d\. .+$/gm) ?? []

describe('buildExplainUrl', () => {
  it('targets chatgpt.com and URI-encodes the prompt', () => {
    const url = buildExplainUrl(singleQuestion, wrongSingle, 'AWS SAA')

    expect(url.startsWith(URL_PREFIX)).toBe(true)
    expect(url).not.toMatch(/[\s"]/)
    expect(promptOf(singleQuestion, wrongSingle, 'AWS SAA')).toContain(singleQuestion.question)
  })

  it('lists the options as lettered lines in option order', () => {
    expect(promptOf(singleQuestion, wrongSingle, 'AWS SAA')).toContain(
      'A. Option one\nB. Option two, with a comma\nC. Option three',
    )
  })

  it.each([
    { label: 'string answer', question: singleQuestion, expected: 'B' },
    { label: 'array answer', question: multiQuestion, expected: 'A, C' },
  ])('lists the correct answer for a $label', ({ question, expected }) => {
    expect(promptOf(question, wrongSingle, 'AWS SAA')).toContain(`## Correct Answer\n${expected}`)
  })

  it.each([
    { label: 'one pick', answer: wrongSingle, expected: 'A' },
    { label: 'several picks', answer: wrongMulti, expected: 'A, B' },
    { label: 'no answer', answer: null, expected: 'No answer selected' },
  ])('states the selected answer with $label', ({ answer, expected }) => {
    expect(promptOf(singleQuestion, answer, 'AWS SAA')).toContain(`## My Selected Answer\n${expected}`)
  })

  it.each([
    {
      label: 'wrong answer',
      answer: wrongSingle,
      headings: [
        '### 1. Correct Answer',
        '### 2. Why My Answer Is Wrong',
        '### 3. Other Options',
        '### 4. Exam Takeaway',
      ],
    },
    {
      label: 'correct answer',
      answer: correctSingle,
      headings: ['### 1. Correct Answer', '### 2. Other Options', '### 3. Exam Takeaway'],
    },
    {
      label: 'no answer',
      answer: null,
      headings: ['### 1. Correct Answer', '### 2. Other Options', '### 3. Exam Takeaway'],
    },
  ])('numbers the sections continuously for a $label', ({ answer, headings }) => {
    expect(sectionHeadings(promptOf(singleQuestion, answer, 'AWS SAA'))).toEqual(headings)
  })

  it('treats an empty selection as no answer', () => {
    expect(promptOf(singleQuestion, emptySelection, 'AWS SAA')).toBe(promptOf(singleQuestion, null, 'AWS SAA'))
  })

  it('names the picks in the mistake section only for a wrong answer', () => {
    expect(promptOf(singleQuestion, wrongMulti, 'AWS SAA')).toContain('(A, B)')
    expect(promptOf(singleQuestion, correctSingle, 'AWS SAA')).not.toContain('Why My Answer Is Wrong')
    expect(promptOf(singleQuestion, null, 'AWS SAA')).not.toContain('Why My Answer Is Wrong')
  })

  it.each([
    { certName: 'AWS SAA', expected: 'AWS SAA certification instructor' },
    { certName: undefined, expected: 'IT certification instructor' },
  ])('uses "$expected" when certName is $certName', ({ certName, expected }) => {
    expect(promptOf(singleQuestion, wrongSingle, certName)).toContain(expected)
  })
})
