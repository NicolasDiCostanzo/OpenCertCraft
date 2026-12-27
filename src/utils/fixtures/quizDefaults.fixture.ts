import type { QuestionProgress, QuizFormState, ThemeGroupFilter } from '../../types'
import type { DefaultsContext, DefaultsCert } from '../quizDefaults'
import { validCertBundle } from './certBundle.fixture'
import { pool, progress } from './filterPool.fixture'

export const cert: DefaultsCert = {
  themes: {
    services: ['lambda', 's3', 'container', 'ec2'],
    concepts: ['encryption', 'api-design'],
    questionTypes: ['troubleshooting'],
  },
  exam: { ...validCertBundle.exam, totalQuestions: 3, timeLimitMinutes: 90 },
}

export const otherCert: DefaultsCert = {
  themes: { domains: ['networking', 'storage'] },
  exam: { ...validCertBundle.exam, totalQuestions: 10, timeLimitMinutes: 30 },
}

export const makeContext = (
  entries: Record<string, QuestionProgress> = {},
  answeredIds: ReadonlySet<string> = new Set(),
  wrongIds: ReadonlySet<string> = new Set(),
): DefaultsContext => ({
  cert,
  pool,
  progress: entries,
  answeredIds,
  wrongIds,
})

export const groups = (
  values: Record<string, string[]> = {},
  match: ThemeGroupFilter['match'] = 'any',
  themes: Record<string, string[]> = cert.themes,
): Record<string, ThemeGroupFilter> =>
  Object.fromEntries(
    Object.keys(themes).map((group): [string, ThemeGroupFilter] => [
      group,
      { values: values[group] ?? [], match },
    ]),
  )

export const validForm: QuizFormState = {
  mode: 'preparation',
  replayMode: 'all',
  count: 2,
  timerEnabled: true,
  timerMinutes: 45,
  includeMatchMode: 'and',
  includeGroups: groups({ concepts: ['encryption'] }),
  excludeGroups: groups({ services: ['ec2'] }),
  selectedTopics: [],
}

const countedWrong = (ids: string[]) =>
  progress(Object.fromEntries(ids.map((id) => [id, { attempts: 1, timesWrong: 1 }])))

export interface SanitizeCase {
  name: string
  raw: unknown
  progress?: Record<string, QuestionProgress>
  answeredIds?: string[]
  wrongIds?: string[]
  expected: QuizFormState
}

export const defaultsForCert: QuizFormState = {
  mode: 'preparation',
  replayMode: 'all',
  count: 3,
  timerEnabled: false,
  timerMinutes: 90,
  includeMatchMode: 'or',
  includeGroups: groups(),
  excludeGroups: groups(),
  selectedTopics: [],
}

export const sanitizeCases: SanitizeCase[] = [
  { name: 'keeps a valid snapshot and drops updatedAt', raw: { ...validForm, updatedAt: 1700000000000 }, expected: validForm },
  { name: 'returns the built-in defaults for null', raw: null, expected: defaultsForCert },
  { name: 'returns the built-in defaults for a string', raw: 'oops', expected: defaultsForCert },
  { name: 'fills every missing field with the built-in default', raw: {}, expected: defaultsForCert },

  {
    name: 'drops a theme group the certification no longer declares',
    raw: { ...validForm, includeGroups: { ...validForm.includeGroups, removed: { values: ['x'], match: 'any' } } },
    expected: validForm,
  },
  {
    name: 'drops a theme value the certification no longer declares',
    raw: { ...validForm, includeGroups: groups({ concepts: ['encryption', 'gone'] }) },
    expected: validForm,
  },
  {
    name: 'fills the groups missing from the snapshot',
    raw: { ...validForm, includeGroups: {}, excludeGroups: {} },
    expected: { ...validForm, includeGroups: groups(), excludeGroups: groups() },
  },
  {
    name: 'resets malformed groups',
    raw: { ...validForm, includeGroups: { concepts: null, services: { values: 'lambda', match: 'any' } } },
    expected: { ...validForm, includeGroups: groups() },
  },
  {
    name: 'resets include groups that are not an object',
    raw: { ...validForm, includeGroups: null },
    expected: { ...validForm, includeGroups: groups() },
  },
  {
    name: 'falls back to match any on an unknown group match',
    raw: { ...validForm, includeGroups: { ...groups(), concepts: { values: ['encryption'], match: 'weird' } } },
    expected: validForm,
  },

  {
    name: 'keeps known topics and drops unknown ones',
    raw: { ...validForm, count: 'all', selectedTopics: ['Security', 'Gone'] },
    expected: { ...validForm, count: 'all', selectedTopics: ['Security'] },
  },
  {
    name: 'resets topics that are not an array',
    raw: { ...validForm, count: 'all', selectedTopics: 'Security' },
    expected: { ...validForm, count: 'all', selectedTopics: [] },
  },

  { name: 'raises a timer below 1 to 1', raw: { ...validForm, timerMinutes: 0 }, expected: { ...validForm, timerMinutes: 1 } },
  { name: 'lowers a timer above 9999 to 9999', raw: { ...validForm, timerMinutes: 20000 }, expected: { ...validForm, timerMinutes: 9999 } },
  { name: 'uses the exam time limit for a non-numeric timer', raw: { ...validForm, timerMinutes: 'abc' }, expected: { ...validForm, timerMinutes: 90 } },
  { name: 'turns the timer off when its flag is not a boolean', raw: { ...validForm, timerEnabled: 'yes' }, expected: { ...validForm, timerEnabled: false } },

  { name: 'falls back to preparation on an unknown mode', raw: { ...validForm, mode: 'weird' }, expected: validForm },
  { name: 'falls back to match mode or on an unknown value', raw: { ...validForm, includeMatchMode: 'xor' }, expected: { ...validForm, includeMatchMode: 'or' } },
  { name: 'falls back to replay all on an unknown replay mode', raw: { ...validForm, replayMode: 'weird' }, expected: validForm },

  { name: 'keeps count all', raw: { ...validForm, count: 'all' }, expected: { ...validForm, count: 'all' } },
  { name: 'clamps a count above the filtered pool', raw: { ...validForm, count: 100 }, expected: validForm },
  { name: 'raises a count of 0 to 1', raw: { ...validForm, count: 0 }, expected: { ...validForm, count: 1 } },
  { name: 'raises a negative count to 1', raw: { ...validForm, count: -3 }, expected: { ...validForm, count: 1 } },
  { name: 'uses the exam question total for a non-numeric count, then clamps it', raw: { ...validForm, count: 'many' }, expected: validForm },
  {
    name: 'turns count into all when the filters match nothing',
    raw: { ...validForm, includeGroups: groups({ services: ['lambda'] }), excludeGroups: groups(), selectedTopics: ['Deployment'], count: 3 },
    expected: { ...validForm, includeGroups: groups({ services: ['lambda'] }), excludeGroups: groups(), selectedTopics: ['Deployment'], count: 'all' },
  },

  {
    name: 'falls back to replay all when history holds no wrong answer, whatever progress counted',
    raw: { ...validForm, replayMode: 'wrong' },
    progress: countedWrong(['q1']),
    expected: validForm,
  },
  {
    name: 'keeps replay wrong and clamps the count to its matches',
    raw: { ...validForm, replayMode: 'wrong' },
    wrongIds: ['q1'],
    expected: { ...validForm, replayMode: 'wrong', count: 1 },
  },
  {
    name: 'keeps replay flagged and clamps the count to its matches',
    raw: { ...validForm, replayMode: 'flagged' },
    progress: progress({ q3: { attempts: 1, flagged: true } }),
    expected: { ...validForm, replayMode: 'flagged', count: 1 },
  },
  {
    name: 'keeps replay wrong or flagged when it matches questions',
    raw: { ...validForm, replayMode: 'wrongOrFlagged' },
    wrongIds: ['q1'],
    progress: progress({ q3: { flagged: true } }),
    expected: { ...validForm, replayMode: 'wrongOrFlagged' },
  },
  {
    name: 'falls back to replay all when no question is wrong or flagged',
    raw: { ...validForm, replayMode: 'wrongOrFlagged' },
    expected: validForm,
  },
  {
    name: 'falls back to replay all when every question was attempted',
    raw: { ...validForm, replayMode: 'unattempted' },
    answeredIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
    expected: validForm,
  },
  {
    name: 'falls back to replay all when the filters leave no wrong question',
    raw: { ...validForm, replayMode: 'wrong' },
    wrongIds: ['q2'],
    expected: validForm,
  },

  {
    name: 'exam: falls back to replay all when fewer questions than the exam total match',
    raw: { ...validForm, mode: 'exam', replayMode: 'wrong' },
    wrongIds: ['q1'],
    expected: { ...validForm, mode: 'exam' },
  },
  {
    name: 'exam: keeps the replay mode when the exam total is reached',
    raw: { ...validForm, mode: 'exam', replayMode: 'wrong' },
    wrongIds: ['q1', 'q2', 'q3'],
    expected: { ...validForm, mode: 'exam', replayMode: 'wrong' },
  },
  {
    name: 'exam: keeps the replay mode even when the hidden filters match nothing',
    raw: { ...validForm, mode: 'exam', replayMode: 'wrong' },
    wrongIds: ['q2', 'q4', 'q5'],
    expected: { ...validForm, mode: 'exam', replayMode: 'wrong', count: 'all' },
  },
]

export interface NormalizeCase {
  name: string
  input: QuizFormState
  expected: QuizFormState
}

export const normalizeCases: NormalizeCase[] = [
  {
    name: 'sorts theme values and topics',
    input: {
      ...validForm,
      count: 'all',
      includeGroups: groups({ services: ['s3', 'lambda'] }),
      selectedTopics: ['Security', 'Deployment'],
    },
    expected: {
      ...validForm,
      count: 'all',
      includeGroups: groups({ services: ['lambda', 's3'] }),
      selectedTopics: ['Deployment', 'Security'],
    },
  },
  {
    name: 'fills missing groups and drops undeclared ones',
    input: { ...validForm, includeGroups: { concepts: { values: ['encryption'], match: 'any' }, removed: { values: ['x'], match: 'any' } } },
    expected: validForm,
  },
  { name: 'clamps the count to the filtered pool', input: { ...validForm, count: 99 }, expected: validForm },
  { name: 'leaves count all as is', input: { ...validForm, count: 'all' }, expected: { ...validForm, count: 'all' } },
]

export interface EqualityCase {
  name: string
  a: QuizFormState
  b: QuizFormState
  equal: boolean
}

export const equalityCases: EqualityCase[] = [
  {
    name: 'ignores the order of theme values',
    a: { ...validForm, count: 'all', includeGroups: groups({ services: ['s3', 'lambda'] }) },
    b: { ...validForm, count: 'all', includeGroups: groups({ services: ['lambda', 's3'] }) },
    equal: true,
  },
  { name: 'ignores updatedAt', a: validForm, b: { ...validForm, updatedAt: 1700000000000 } as QuizFormState, equal: true },
  { name: 'ignores a count above the filtered pool', a: { ...validForm, count: 2 }, b: { ...validForm, count: 50 }, equal: true },
  { name: 'detects a changed timer', a: validForm, b: { ...validForm, timerMinutes: 46 }, equal: false },
  { name: 'detects a changed mode', a: validForm, b: { ...validForm, mode: 'exam' }, equal: false },
  {
    name: 'detects a changed theme value',
    a: validForm,
    b: { ...validForm, includeGroups: groups({ concepts: ['api-design'] }) },
    equal: false,
  },
]
