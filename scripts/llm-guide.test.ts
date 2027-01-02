import { describe, expect, it } from 'vitest'
import { extractGuideText, MAX_GUIDE_CHARS } from './llm-guide.mjs'
import markupCases from './fixtures/llm-guide/cases.json'

describe('extractGuideText', () => {
  it.each(markupCases)('keeps guide text that follows $name', ({ open, close }) => {
    const html = `${open}${'x'.repeat(MAX_GUIDE_CHARS)}${close}<h2>Terraform modules</h2>`
    expect(extractGuideText(html)).toBe('Terraform modules')
  })
})
