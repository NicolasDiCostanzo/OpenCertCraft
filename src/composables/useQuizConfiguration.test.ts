import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, nextTick, ref } from 'vue'
import { router } from '../router'
import { useQuizSessionStore } from '../stores/quizSession'
import { useUserAccountStore } from '../stores/userAccount'
import { useUserQuizDefaultsStore } from '../stores/userQuizDefaults'
import { useUserProgressStore } from '../stores/userProgress'
import { useQuizHistoryStore } from '../stores/quizHistory'
import type { QuizDefaultsEntry, QuizFormState, ReplayMode } from '../types'

vi.mock('./useQuizLoader', async () => {
  const { examCertBundle } = await import('../utils/fixtures/certBundle.fixture')
  return {
    useQuizLoader: () => ({
      availableCerts: [],
      ensureCertLoaded: async () => true,
      getCert: () => examCertBundle,
      activePool: () => examCertBundle.questions,
    }),
  }
})

import { examCertBundle } from '../utils/fixtures/certBundle.fixture'
import {
  builtinForm,
  countCases,
  entryOf,
  groupsOf,
  initCases,
  orderedForm,
  saveStateCases,
  savedForm,
} from '../utils/fixtures/quizConfiguration.fixture'
import { makeMergeEntry } from '../utils/fixtures/historyEntries.fixture'
import { useQuizConfiguration } from './useQuizConfiguration'

const wrongIds = Array.from({ length: 12 }, (_, index) => `sec-${index + 1}`)
const flaggedIds = ['dep-1', 'dep-2', 'dep-3']

let wrapper: ReturnType<typeof mount> | undefined
const certCodeSource = ref(examCertBundle.exam.code)

function setup(saved: Record<string, unknown> = {}) {
  certCodeSource.value = examCertBundle.exam.code
  const pinia = createPinia()
  setActivePinia(pinia)
  useUserAccountStore().accountMode = 'local'
  Object.assign(useUserQuizDefaultsStore().byExamCode, saved as Record<string, QuizDefaultsEntry>)
  const progress = useUserProgressStore()
  const missed = Object.fromEntries(wrongIds.map((id): [string, [boolean, number]] => [id, [false, 500]]))
  useQuizHistoryStore().record({ ...makeMergeEntry('h1', 0, 1000, missed), certCode: examCertBundle.exam.code })
  for (const id of flaggedIds) progress.toggleFlag(examCertBundle.exam.code, id)

  let config!: ReturnType<typeof useQuizConfiguration>
  wrapper = mount(
    defineComponent({
      setup() {
        config = useQuizConfiguration(
          computed(() => certCodeSource.value),
          computed(() => examCertBundle),
          computed(() => examCertBundle.questions),
        )
        return () => null
      },
    }),
    { global: { plugins: [pinia, router] } },
  )
  return config
}

beforeEach(async () => {
  setActivePinia(createPinia())
  useUserAccountStore().accountMode = 'local'
  await router.push('/')
})

afterEach(() => {
  wrapper?.unmount()
})

describe('useQuizConfiguration in exam mode', () => {
  it('builds the real weighted exam with the real time limit, ignoring count and filters', async () => {
    const config = setup()
    config.mode.value = 'exam'
    config.count.value = 3
    config.selectedTopics.value = ['Security']
    config.includeGroups.services = { values: ['lambda'], match: 'any' }

    await config.startQuiz()

    const session = useQuizSessionStore().currentSession!
    const byTopic = (topic: string) => session.questions.filter((question) => question.topic === topic).length
    expect(session.mode).toBe('exam')
    expect(session.questions).toHaveLength(examCertBundle.exam.totalQuestions)
    expect([byTopic('Security'), byTopic('Deployment')]).toEqual([6, 4])
    expect(session.deadlineAt! - session.startedAt).toBe(examCertBundle.exam.timeLimitMinutes * 60_000)
  })

  it.each<[ReplayMode, boolean]>([
    ['all', true],
    ['wrong', true],
    ['flagged', false],
    ['unattempted', true],
  ])('replay %s is selectable only when it can fill the exam: %s', (replay, expected) => {
    const config = setup()

    expect(config.examReplayAvailability.value[replay]).toBe(expected)
  })

  it('draws the exam from the replay pool only', async () => {
    const config = setup()
    config.mode.value = 'exam'
    config.replayMode.value = 'wrong'

    await config.startQuiz()

    const ids = useQuizSessionStore().currentSession!.questions.map((question) => question.id)
    expect(ids).toHaveLength(examCertBundle.exam.totalQuestions)
    expect(ids.every((id) => wrongIds.includes(id))).toBe(true)
  })

  it.each<[ReplayMode, ReplayMode]>([
    ['flagged', 'all'],
    ['wrong', 'wrong'],
  ])('switching to exam with replay %s leaves replay %s', async (initial, expected) => {
    const config = setup()
    config.replayMode.value = initial

    config.mode.value = 'exam'
    await nextTick()

    expect(config.replayMode.value).toBe(expected)
  })
})

describe('useQuizConfiguration timer', () => {
  it('defaults the timer to off with the real exam duration as its length', () => {
    const config = setup()

    expect(config.timerEnabled.value).toBe(false)
    expect(config.timerMinutes.value).toBe(examCertBundle.exam.timeLimitMinutes)
  })

  it('turns the timer off when the certification changes', async () => {
    const config = setup()
    config.timerEnabled.value = true

    certCodeSource.value = 'OTHER-CERT'
    await nextTick()

    expect(config.timerEnabled.value).toBe(false)
  })

  it.each([
    { mode: 'preparation', timerEnabled: false, timerMinutes: 45, expectedMinutes: undefined },
    { mode: 'preparation', timerEnabled: true, timerMinutes: 45, expectedMinutes: 45 },
    { mode: 'preparation', timerEnabled: true, timerMinutes: 9999, expectedMinutes: 9999 },
    { mode: 'exam', timerEnabled: false, timerMinutes: 5, expectedMinutes: examCertBundle.exam.timeLimitMinutes },
    { mode: 'exam', timerEnabled: true, timerMinutes: 5, expectedMinutes: examCertBundle.exam.timeLimitMinutes },
  ] as const)(
    '$mode with timer enabled=$timerEnabled and $timerMinutes min gives a $expectedMinutes min deadline',
    async ({ mode, timerEnabled, timerMinutes, expectedMinutes }) => {
      const config = setup()
      config.mode.value = mode
      config.timerEnabled.value = timerEnabled
      config.timerMinutes.value = timerMinutes

      await config.startQuiz()

      const session = useQuizSessionStore().currentSession!
      const deadline = session.deadlineAt === undefined ? undefined : session.deadlineAt - session.startedAt
      expect(deadline).toBe(expectedMinutes === undefined ? undefined : expectedMinutes * 60_000)
    },
  )
})

describe('useQuizConfiguration in preparation mode', () => {
  it('takes "I got wrong" from quiz history, not from progress counters', async () => {
    const config = setup()
    useUserProgressStore().recordAnswer(examCertBundle.exam.code, 'dep-1', false)
    config.replayMode.value = 'wrong'
    config.count.value = 'all'

    await config.startQuiz()

    const ids = useQuizSessionStore().currentSession!.questions.map((question) => question.id)
    expect(ids.sort()).toEqual([...wrongIds].sort())
  })

  it('marks include values impossible when no compatible question carries them', () => {
    const config = setup()
    config.replayMode.value = 'wrong'

    expect(config.includeDisabledValues.value.services).toContain('s3')
    expect(config.includeDisabledValues.value.services).not.toContain('lambda')
  })

  it('keeps individually-present values possible when the combination matches nothing', () => {
    const config = setup()
    config.includeGroups.services = { values: ['lambda', 's3'], match: 'all' }

    expect(config.matchingCount.value).toBe(0)
    expect(config.includeDisabledValues.value.services).not.toContain('lambda')
    expect(config.includeDisabledValues.value.services).not.toContain('s3')
  })

  it('disables replay modes that would leave zero matches', () => {
    const config = setup()
    config.includeGroups.services = { values: ['s3'], match: 'any' }

    expect(config.prepReplayDisabled.value.wrong).toBe(true)
    expect(config.prepReplayDisabled.value.flagged).toBe(false)
    expect(config.prepReplayDisabled.value.unattempted).toBe(false)
    expect(config.prepReplayDisabled.value.all).toBe(false)
  })

  it('disables topics that would leave zero matches', () => {
    const config = setup()
    config.includeGroups.services = { values: ['lambda'], match: 'all' }

    expect(config.topicDisabledValues.value).toContain('Deployment')
    expect(config.topicDisabledValues.value).not.toContain('Security')
  })

  it('disables exclude values already selected in include', () => {
    const config = setup()
    config.includeGroups.services = { values: ['lambda'], match: 'any' }

    expect(config.excludeDisabledValues.value.services).toContain('lambda')
  })

  it('disables exclude values no compatible question carries', () => {
    const config = setup()
    config.includeGroups.services = { values: ['lambda'], match: 'any' }

    expect(config.excludeDisabledValues.value.services).toContain('s3')
  })

  it('leaves exclude values enabled when nothing is included', () => {
    const config = setup()

    expect(config.excludeDisabledValues.value.services).not.toContain('lambda')
    expect(config.excludeDisabledValues.value.services).not.toContain('s3')
  })
})


const code = examCertBundle.exam.code
const seeded = (raw: unknown): Record<string, unknown> => (raw === undefined ? {} : { [code]: entryOf(raw) })

function formOf(config: ReturnType<typeof useQuizConfiguration>): QuizFormState {
  return JSON.parse(
    JSON.stringify({
      mode: config.mode.value,
      replayMode: config.replayMode.value,
      count: config.count.value,
      timerEnabled: config.timerEnabled.value,
      timerMinutes: config.timerMinutes.value,
      includeMatchMode: config.includeMatchMode.value,
      includeGroups: config.includeGroups,
      excludeGroups: config.excludeGroups,
      selectedTopics: config.selectedTopics.value,
    }),
  )
}

describe('useQuizConfiguration defaults on load', () => {
  it.each(initCases)('$name', async ({ saved, expected }) => {
    const config = setup(seeded(saved))
    await nextTick()

    expect(formOf(config)).toEqual(expected)
  })
})

describe('useQuizConfiguration defaults on certification change', () => {
  it('returns every field to the built-in defaults when the new certification has no snapshot', async () => {
    const config = setup(seeded(savedForm))
    await nextTick()

    certCodeSource.value = 'OTHER-CERT'
    await nextTick()

    expect(formOf(config)).toEqual(builtinForm)
  })

  it('applies the snapshot of the certification switched to', async () => {
    const otherForm = { ...savedForm, replayMode: 'all' }
    const config = setup({ 'OTHER-CERT': entryOf(otherForm) })
    await nextTick()

    certCodeSource.value = 'OTHER-CERT'
    await nextTick()

    expect(formOf(config)).toEqual(otherForm)
  })

  it('restores each certification its own snapshot when switching back and forth', async () => {
    const otherForm = { ...savedForm, replayMode: 'all', count: 7 }
    const config = setup({ [code]: entryOf(savedForm), 'OTHER-CERT': entryOf(otherForm) })
    await nextTick()

    certCodeSource.value = 'OTHER-CERT'
    await nextTick()
    expect(formOf(config)).toEqual(otherForm)

    certCodeSource.value = code
    await nextTick()
    expect(formOf(config)).toEqual(savedForm)
  })
})

describe('useQuizConfiguration count clamp', () => {
  it.each(countCases)('$name', async ({ count, change, expected }) => {
    const config = setup()
    config.count.value = count
    await nextTick()

    if (change.replayMode) config.replayMode.value = change.replayMode
    if (change.selectedTopics) config.selectedTopics.value = change.selectedTopics
    if (change.includeServices) config.includeGroups.services = { values: change.includeServices, match: 'any' }
    await nextTick()

    expect(config.count.value).toBe(expected)
  })

  it('keeps the preparation count while replay changes in exam mode, then clamps it on returning to preparation', async () => {
    const config = setup()
    config.count.value = 30
    await nextTick()

    config.mode.value = 'exam'
    config.replayMode.value = 'wrong'
    await nextTick()
    expect(config.count.value).toBe(30)

    config.mode.value = 'preparation'
    await nextTick()
    expect(config.count.value).toBe(12)
  })

  it('returns to preparation with the full count when the pool grew back in exam mode', async () => {
    const config = setup()
    config.count.value = 30
    config.mode.value = 'exam'
    config.replayMode.value = 'wrong'
    await nextTick()

    config.replayMode.value = 'all'
    config.mode.value = 'preparation'
    await nextTick()

    expect(config.count.value).toBe(30)
  })

  it('does not raise the count again when the pool grows back', async () => {
    const config = setup()
    config.count.value = 15
    config.replayMode.value = 'flagged'
    await nextTick()

    config.replayMode.value = 'all'
    await nextTick()

    expect(config.count.value).toBe(3)
  })
})

describe('useQuizConfiguration saved state', () => {
  it.each(saveStateCases)('$name', async ({ saved, edit, hasSnapshot, isSaved }) => {
    const config = setup(seeded(saved))
    await nextTick()

    if (edit === 'timer') config.timerMinutes.value += 1
    if (edit === 'timerAndBack') {
      config.timerMinutes.value += 1
      await nextTick()
      config.timerMinutes.value -= 1
    }
    if (edit === 'reorderValues') config.includeGroups.services = { values: ['s3', 'lambda'], match: 'any' }
    await nextTick()

    expect([config.hasSnapshot.value, config.isSaved.value]).toEqual([hasSnapshot, isSaved])
  })

  it('saves the current form under the certification and reports it as saved', async () => {
    const config = setup()
    config.timerEnabled.value = true
    config.selectedTopics.value = ['Security']
    await nextTick()

    config.saveDefaults()
    await nextTick()

    expect(useUserQuizDefaultsStore().byExamCode[code]).toEqual({ ...formOf(config), updatedAt: expect.any(Number) })
    expect([config.hasSnapshot.value, config.isSaved.value]).toEqual([true, true])
  })

  it.each([
    { name: 'falls back to all when the selected replay mode matches nothing', replay: 'flagged', lambdaOnly: true, expected: 'all' },
    { name: 'keeps a replay mode that still has matches', replay: 'wrong', lambdaOnly: false, expected: 'wrong' },
  ] as const)('saves a form whose replay mode $name and reports it as saved', async ({ replay, lambdaOnly, expected }) => {
    const config = setup()
    config.replayMode.value = replay
    if (lambdaOnly) config.includeGroups.services = { values: ['lambda'], match: 'any' }
    await nextTick()

    config.saveDefaults()
    await nextTick()

    expect(config.replayMode.value).toBe(expected)
    expect(useUserQuizDefaultsStore().byExamCode[code].replayMode).toBe(expected)
    expect(config.isSaved.value).toBe(true)
  })

  it('saves the hidden preparation fields while in exam mode', async () => {
    const config = setup()
    config.mode.value = 'exam'
    config.count.value = 7
    config.selectedTopics.value = ['Security']
    config.includeGroups.services = { values: ['lambda'], match: 'any' }
    await nextTick()

    config.saveDefaults()

    expect(useUserQuizDefaultsStore().byExamCode[code]).toMatchObject({
      mode: 'exam',
      count: 7,
      selectedTopics: ['Security'],
      includeGroups: groupsOf(['lambda']),
    })
  })

  it('keeps the snapshot of another certification untouched', async () => {
    const config = setup(seeded(savedForm))
    await nextTick()
    config.saveDefaults()

    certCodeSource.value = 'OTHER-CERT'
    await nextTick()

    expect(Object.keys(useUserQuizDefaultsStore().byExamCode)).toEqual([code])
    expect(config.hasSnapshot.value).toBe(false)
  })

  it('reloads the snapshot into the form on reset', async () => {
    const config = setup(seeded(orderedForm))
    await nextTick()
    config.mode.value = 'exam'
    config.timerMinutes.value = 99
    config.selectedTopics.value = ['Deployment']
    await nextTick()

    config.resetToDefaults()
    await nextTick()

    expect(formOf(config)).toEqual(orderedForm)
    expect(config.isSaved.value).toBe(true)
  })

  it('deletes the snapshot on clear and leaves the form as it is', async () => {
    const config = setup(seeded(savedForm))
    await nextTick()
    const before = formOf(config)

    config.clearDefaults()
    await nextTick()

    expect(useUserQuizDefaultsStore().byExamCode[code]).toBeUndefined()
    expect([config.hasSnapshot.value, config.isSaved.value]).toEqual([false, false])
    expect(formOf(config)).toEqual(before)
  })
})
