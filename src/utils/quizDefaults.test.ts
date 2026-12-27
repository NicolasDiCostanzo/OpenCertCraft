import { isDeepStrictEqual } from 'node:util'
import { describe, expect, it } from 'vitest'
import { buildDefaults, normalizeForm, sanitizeSnapshot } from './quizDefaults'
import {
  cert,
  defaultsForCert,
  equalityCases,
  groups,
  makeContext,
  normalizeCases,
  otherCert,
  sanitizeCases,
  validForm,
} from './fixtures/quizDefaults.fixture'

describe('buildDefaults', () => {
  it.each([
    {
      name: 'a certification with its exam facts',
      input: cert,
      expected: defaultsForCert,
    },
    {
      name: 'another certification, recomputed from its own exam facts and themes',
      input: otherCert,
      expected: {
        ...defaultsForCert,
        count: 10,
        timerMinutes: 30,
        includeGroups: groups({}, 'any', otherCert.themes),
        excludeGroups: groups({}, 'any', otherCert.themes),
      },
    },
  ])('builds the built-in defaults for $name', ({ input, expected }) => {
    expect(buildDefaults(input)).toEqual(expected)
  })
})

describe('sanitizeSnapshot', () => {
  it.each(sanitizeCases)('$name', ({ raw, progress, answeredIds, wrongIds, expected }) => {
    expect(sanitizeSnapshot(raw, makeContext(progress, new Set(answeredIds), new Set(wrongIds)))).toEqual(expected)
  })

  it('does not mutate the stored snapshot it reads', () => {
    const raw = {
      ...validForm,
      includeGroups: { ...groups({ concepts: ['encryption', 'gone'] }), removed: { values: ['x'], match: 'any' } },
      selectedTopics: ['Gone'],
      timerMinutes: 20000,
    }
    const before = structuredClone(raw)

    sanitizeSnapshot(raw, makeContext())

    expect(raw).toEqual(before)
  })
})

describe('normalizeForm', () => {
  it.each(normalizeCases)('$name', ({ input, expected }) => {
    expect(normalizeForm(input, makeContext())).toEqual(expected)
  })

  it.each(equalityCases)('treats two forms as equal or not: $name', ({ a, b, equal }) => {
    const context = makeContext()

    expect(isDeepStrictEqual(normalizeForm(a, context), normalizeForm(b, context))).toBe(equal)
  })

  it.each(sanitizeCases)('is stable on a sanitized snapshot: $name', ({ raw, progress, answeredIds, wrongIds }) => {
    const context = makeContext(progress, new Set(answeredIds), new Set(wrongIds))
    const sanitized = sanitizeSnapshot(raw, context)
    const normalized = normalizeForm(sanitized, context)

    expect(normalizeForm(normalized, context)).toEqual(normalized)
  })
})
