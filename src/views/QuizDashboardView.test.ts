import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { activeCert, retiredCert } from '../components/cert/fixtures/retiredCerts.fixture'
import { links } from '../config'
import { useQuizHistoryStore } from '../stores/quizHistory'
import { useQuizSessionStore } from '../stores/quizSession'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { useUserProgressStore } from '../stores/userProgress'
import { texts } from '../texts/en'
import type { QuizHistoryEntry, QuizMode } from '../types'
import { makeMergeEntry } from '../utils/fixtures/historyEntries.fixture'
import { confirmationCases, makeSession, replayBank, replayEntry } from './fixtures/replayDashboard.fixture'
import QuizDashboardView from './QuizDashboardView.vue'

const defaultQuestions = [
  { id: 'q1', question: 'Q1?', options: ['A', 'B'], answers: 'A', topic: 'Security', themes: { services: ['lambda'] } },
]

const { pushLocalData, bank } = vi.hoisted(() => ({
  pushLocalData: vi.fn(),
  bank: { questions: [] as unknown[], examExtras: {} as Record<string, string>, groups: [] as unknown[] },
}))

vi.mock('../composables/useAccount', () => ({
  useAccount: () => ({ pushLocalData }),
}))

vi.mock('../composables/useQuizLoader', () => ({
  useQuizLoader: () => ({
    groupedCerts: bank.groups,
    getCert: () => ({
      version: 1,
      exam: { name: 'Test', code: 'TEST', totalQuestions: 2, timeLimitMinutes: 10, passingScore: { passingScore: 700, scale: 1000 }, ...bank.examExtras },
      themes: { services: ['lambda'] },
      questions: bank.questions,
    }),
  }),
}))

const pinia = createPinia()
setActivePinia(pinia)

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'cert-selector', component: { template: '<div/>' } },
    { path: '/certs/:certCode', name: 'quiz-dashboard', component: QuizDashboardView, props: true },
    { path: '/certs/:certCode/configure', name: 'quiz-configure', component: { template: '<div/>' } },
    { path: '/certs/:certCode/quiz', name: 'quiz-session', component: { template: '<div/>' } },
    { path: '/certs/:certCode/flagged', name: 'flagged-review', component: { template: '<div/>' } },
    { path: '/certs/:certCode/topic/:topic', name: 'topic-review', component: { template: '<div/>' } },
    { path: '/certs/:certCode/theme/:themeGroup/:themeValue', name: 'theme-review', component: { template: '<div/>' } },
  ],
})

describe('QuizDashboardView', () => {
  beforeEach(() => {
    pushLocalData.mockClear()
    bank.questions = defaultQuestions
    bank.examExtras = {}
    bank.groups = []
    useUserProgressStore().byExamCode = {}
    useQuizHistoryStore().entries = []
  })

  it('shows the flagged review button when a question is flagged without any quiz history', async () => {
    const progressStore = useUserProgressStore()
    progressStore.byExamCode['TEST'] = {
      q1: { questionId: 'q1', attempts: 1, timesCorrect: 0, timesWrong: 1, flagged: true, lastSeenAt: 1 },
    }

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    const button = wrapper.find('.flagged-review-btn')
    expect(button.exists()).toBe(true)
    expect(button.attributes('disabled')).toBeUndefined()
  })

  it('shows no review breakdown when there is no history and nothing flagged', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    expect(wrapper.find('.flagged-review-btn').exists()).toBe(false)
  })

  it('headlines the page with the practice test wording and the exam code, and names the exam in its About section', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    expect(wrapper.find('h1').text()).toContain('practice test')
    expect(wrapper.find('h1').text()).toContain('TEST')
    expect(wrapper.find('details.about summary h2').text()).toContain('TEST')
  })

  it('shows the exam overview and a link to the official guide inside the About section', async () => {
    bank.examExtras = { overview: 'For admins who run clusters.', officialUrl: 'https://example.com/guide' }

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    const about = wrapper.get('details.about')
    expect(about.text()).toContain('For admins who run clusters.')
    expect(about.get('a.about__guide').attributes('href')).toBe('https://example.com/guide')
    expect(about.get('a.about__guide').attributes('rel')).toContain('noopener')
  })

  it('shows neither overview nor official guide link when the exam declares none', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    expect(wrapper.find('a.about__guide').exists()).toBe(false)
    expect(wrapper.find('.about__overview').exists()).toBe(false)
  })

  it('advises a first mock exam only while the certification has no quiz history', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
    expect(wrapper.find('.mock-exam-tip').exists()).toBe(true)

    useQuizHistoryStore().entries.push({
      id: 'h1',
      certCode: 'TEST',
      mode: 'exam',
      startedAt: 0,
      finishedAt: 1,
      questionIds: ['q1'],
      answers: {},
      flags: [],
      result: { percentCorrect: 100, passed: true, timesCorrect: 1, totalAnswered: 1 },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.mock-exam-tip').exists()).toBe(false)
  })

  it('folds the About this exam section by default while keeping its text in the DOM', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    const about = wrapper.find('details.about')
    expect(about.exists()).toBe(true)
    expect(about.attributes('open')).toBeUndefined()
    expect(about.text()).toContain('TEST')
  })

  it('shows sample questions drawn from the bank when some have an explanation', async () => {
    bank.questions = [{ ...defaultQuestions[0], explanation: 'Because A.' }]

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    expect(wrapper.find('.samples').exists()).toBe(true)
    expect(wrapper.find('.samples').text()).toContain('Because A.')
  })

  it('shows no sample section when no bank question is eligible', async () => {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    expect(wrapper.find('.samples').exists()).toBe(false)
  })

  it('syncs to the backend after deleting a history entry', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries.push({
      id: 'h1',
      certCode: 'TEST',
      mode: 'preparation',
      startedAt: 0,
      finishedAt: 1,
      questionIds: ['q1'],
      answers: {},
      flags: [],
      result: { percentCorrect: 100, passed: true, timesCorrect: 1, totalAnswered: 1 },
    })

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })

    wrapper.findComponent({ name: 'QuizHistoryList' }).vm.$emit('request-delete', 'h1')
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
    await wrapper.vm.$nextTick()

    expect(historyStore.entries).toHaveLength(0)
    expect(pushLocalData).toHaveBeenCalledOnce()
  })

  it('navigates to the history review route when QuizHistoryList emits review', async () => {
    useQuizHistoryStore().entries.push({
      id: 'h1',
      certCode: 'TEST',
      mode: 'preparation',
      startedAt: 0,
      finishedAt: 1,
      questionIds: ['q1'],
      answers: {},
      flags: [],
      result: { percentCorrect: 100, passed: true, timesCorrect: 1, totalAnswered: 1 },
    })

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)

    await wrapper.findComponent({ name: 'QuizHistoryList' }).vm.$emit('review', 'h1')

    expect(pushSpy).toHaveBeenCalledWith({ name: 'quiz-history-review', params: { certCode: 'TEST', entryId: 'h1' } })
    pushSpy.mockRestore()
  })

  it('navigates to the flagged review route when ReviewBreakdown emits reviewFlagged', async () => {
    useUserProgressStore().byExamCode['TEST'] = {
      q1: { questionId: 'q1', attempts: 1, timesCorrect: 0, timesWrong: 1, flagged: true, lastSeenAt: 1 },
    }

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)

    await wrapper.findComponent({ name: 'ReviewBreakdown' }).vm.$emit('reviewFlagged')

    expect(pushSpy).toHaveBeenCalledWith({ name: 'flagged-review', params: { certCode: 'TEST' } })
    pushSpy.mockRestore()
  })

  it.each([
    { name: 'a miss counted in progress only', timesWrong: 1, entries: [], enabled: false },
    { name: 'a wrong last answer in history', timesWrong: 0, entries: [historyFor('h1', 1000, { q1: [false, 500] })], enabled: true },
  ])('offers the wrong review for $name: $enabled', async ({ timesWrong, entries, enabled }) => {
    useUserProgressStore().byExamCode['TEST'] = {
      q1: { questionId: 'q1', attempts: 1, timesCorrect: 1 - timesWrong, timesWrong, flagged: false, lastSeenAt: 1 },
    }
    useQuizHistoryStore().entries = entries

    const wrapper = await mountDashboard()

    const button = wrapper.find('.wrong-review-btn')
    expect(button.exists() && button.attributes('disabled') === undefined).toBe(enabled)
  })

  it('navigates to the wrong review route when ReviewBreakdown emits reviewWrong', async () => {
    useQuizHistoryStore().entries = [historyFor('h1', 1000, { q1: [false, 500] })]

    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)

    await wrapper.findComponent({ name: 'ReviewBreakdown' }).vm.$emit('reviewWrong')

    expect(pushSpy).toHaveBeenCalledWith({ name: 'wrong-review', params: { certCode: 'TEST' } })
    pushSpy.mockRestore()
  })
})

const mergeBank = [
  defaultQuestions[0],
  { id: 'q2', question: 'Q2?', options: ['A', 'B'], answers: 'A', topic: 'Security', themes: { services: ['lambda'] } },
]

type AnswerSpec = Parameters<typeof makeMergeEntry>[3]

function historyFor(id: string, finishedAt: number, answered: AnswerSpec, mode: QuizMode = 'preparation'): QuizHistoryEntry {
  return { ...makeMergeEntry(id, finishedAt - 1000, finishedAt, answered), certCode: 'TEST', mode }
}

async function mountDashboard() {
  await router.push('/certs/TEST')
  return mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
}

type Wrapper = Awaited<ReturnType<typeof mountDashboard>>

function checkbox(wrapper: Wrapper, id: string) {
  const item = wrapper.findAllComponents({ name: 'QuizHistoryItem' }).find((c) => c.props('entry').id === id)
  return item!.get('input.entry-select')
}

describe('QuizDashboardView merging history', () => {
  beforeEach(() => {
    pushLocalData.mockClear()
    bank.questions = mergeBank
    bank.examExtras = {}
    useUserProgressStore().byExamCode = {}
    useQuizHistoryStore().entries = []
  })

  it.each([
    { name: 'no entries', modes: [], expected: false },
    { name: 'one preparation entry', modes: ['preparation'], expected: false },
    { name: 'one preparation and one exam entry', modes: ['preparation', 'exam'], expected: false },
    { name: 'two preparation entries', modes: ['preparation', 'preparation'], expected: true },
    { name: 'two preparation entries and an exam entry', modes: ['preparation', 'preparation', 'exam'], expected: true },
  ] as { name: string; modes: QuizMode[]; expected: boolean }[])('offers merging: $name -> $expected', async ({ modes, expected }) => {
    useQuizHistoryStore().entries = modes.map((mode, i) => historyFor(`h${i}`, (i + 1) * 1000, { q1: [true, 1] }, mode))

    const wrapper = await mountDashboard()

    expect(wrapper.find('.merge-btn').exists()).toBe(expected)
  })

  it('lets only preparation entries be selected in select mode', async () => {
    useQuizHistoryStore().entries = [
      historyFor('p1', 1000, { q1: [true, 1] }),
      historyFor('p2', 2000, { q2: [true, 1] }),
      historyFor('x1', 3000, { q1: [true, 1] }, 'exam'),
    ]
    const wrapper = await mountDashboard()
    expect(wrapper.find('input.entry-select').exists()).toBe(false)

    await wrapper.get('.merge-btn').trigger('click')

    expect(wrapper.findAll('input.entry-select')).toHaveLength(2)
  })

  it('enables the merge action only once at least two entries are selected', async () => {
    useQuizHistoryStore().entries = [historyFor('p1', 1000, { q1: [true, 1] }), historyFor('p2', 2000, { q2: [true, 1] })]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    const isDisabled = () => wrapper.get('.merge-confirm-btn').attributes('disabled') !== undefined
    expect(isDisabled()).toBe(true)

    await checkbox(wrapper, 'p1').setValue(true)
    expect(isDisabled()).toBe(true)

    await checkbox(wrapper, 'p2').setValue(true)
    expect(isDisabled()).toBe(false)
  })

  it.each([
    { name: 'no shared question', second: { q2: [true, 5] }, overlap: 0 },
    { name: 'one shared question', second: { q1: [true, 5], q2: [true, 6] }, overlap: 1 },
  ] as { name: string; second: AnswerSpec; overlap: number }[])('confirmation reports the overlap: $name', async ({ second, overlap }) => {
    useQuizHistoryStore().entries = [historyFor('p1', 1000, { q1: [false, 1] }), historyFor('p2', 2000, second)]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)

    await wrapper.get('.merge-confirm-btn').trigger('click')

    expect(wrapper.findComponent({ name: 'ConfirmModal' }).props('message')).toBe(texts.mergeQuizzesMessage(2, overlap))
  })

  it('replaces the selected entries with one merged entry, leaves the others, leaves select mode and syncs', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries = [
      historyFor('p1', 1000, { q1: [false, 100] }),
      historyFor('p2', 2000, { q1: [true, 1500], q2: [true, 1600] }),
      historyFor('p3', 3000, { q2: [false, 2500] }),
    ]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)
    await wrapper.get('.merge-confirm-btn').trigger('click')

    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
    await wrapper.vm.$nextTick()

    expect(historyStore.entries).toHaveLength(2)
    expect(historyStore.entries.some((e) => e.id === 'p3')).toBe(true)
    const merged = historyStore.entries.find((e) => e.id !== 'p3')!
    expect(merged).toMatchObject({
      certCode: 'TEST',
      mode: 'preparation',
      questionIds: ['q1', 'q2'],
      result: { timesCorrect: 2, totalAnswered: 2 },
    })
    expect(pushLocalData).toHaveBeenCalledOnce()
    expect(wrapper.find('input.entry-select').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false)
  })

  it.each([
    { name: 'one selected entry is deleted', deleted: ['p2'], remaining: 1 },
    { name: 'every selected entry is deleted', deleted: ['p1', 'p2'], remaining: 0 },
  ])('keeps the merge unavailable when $name while selecting', async ({ deleted, remaining }) => {
    useQuizHistoryStore().entries = [
      historyFor('p1', 1000, { q1: [true, 1] }),
      historyFor('p2', 2000, { q2: [true, 1] }),
      historyFor('p3', 3000, { q1: [true, 2] }),
    ]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)

    for (const id of deleted) {
      wrapper.findComponent({ name: 'QuizHistoryList' }).vm.$emit('request-delete', id)
      await wrapper.vm.$nextTick()
      wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
    }

    const button = wrapper.get('.merge-confirm-btn')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toContain(texts.mergeSelected(remaining))
  })

  it('shows an error and keeps every entry without syncing when a selected entry has invalid dates', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries = [
      { ...historyFor('p1', 1000, { q1: [true, 1] }), startedAt: 5000 },
      historyFor('p2', 2000, { q2: [true, 1] }),
    ]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)
    await wrapper.get('.merge-confirm-btn').trigger('click')

    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
    await wrapper.vm.$nextTick()

    expect(historyStore.entries.map((e) => e.id).sort()).toEqual(['p1', 'p2'])
    expect(pushLocalData).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toBe(texts.mergeInvalidDates)
    expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false)
  })

  it('clears the merge error when the selection changes', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries = [
      { ...historyFor('p1', 1000, { q1: [true, 1] }), startedAt: 5000 },
      historyFor('p2', 2000, { q2: [true, 1] }),
    ]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)
    await wrapper.get('.merge-confirm-btn').trigger('click')
    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)

    await checkbox(wrapper, 'p1').setValue(false)

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('keeps every entry and does not sync when the merge is cancelled', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries = [historyFor('p1', 1000, { q1: [true, 1] }), historyFor('p2', 2000, { q2: [true, 1] })]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)
    await checkbox(wrapper, 'p2').setValue(true)
    await wrapper.get('.merge-confirm-btn').trigger('click')

    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()

    expect(historyStore.entries.map((e) => e.id).sort()).toEqual(['p1', 'p2'])
    expect(pushLocalData).not.toHaveBeenCalled()
  })

  it('leaves select mode without merging when selection is cancelled', async () => {
    const historyStore = useQuizHistoryStore()
    historyStore.entries = [historyFor('p1', 1000, { q1: [true, 1] }), historyFor('p2', 2000, { q2: [true, 1] })]
    const wrapper = await mountDashboard()
    await wrapper.get('.merge-btn').trigger('click')
    await checkbox(wrapper, 'p1').setValue(true)

    await wrapper.get('.merge-cancel-btn').trigger('click')

    expect(wrapper.find('input.entry-select').exists()).toBe(false)
    expect(historyStore.entries).toHaveLength(2)
  })
})

describe('QuizDashboardView replay', () => {
  const sessionStore = () => useQuizSessionStore()
  const sortedIds = (questions: { id: string }[] | undefined) => questions?.map((q) => q.id).sort()

  beforeEach(() => {
    bank.questions = replayBank
    useUserProgressStore().byExamCode = {}
    useQuizHistoryStore().entries = [replayEntry]
    sessionStore().session = null
  })

  async function replayWrong() {
    await router.push('/certs/TEST')
    const wrapper = mount(QuizDashboardView, { global: { plugins: [pinia, router] }, props: { certCode: 'TEST' } })
    await wrapper.get('.entry-replay__wrong').setValue(true)
    await wrapper.get('.entry-replay__start').trigger('click')
    await flushPromises()
    return wrapper
  }

  it('starts a preparation session with the replayed questions, no timer and flags seeded from progress', async () => {
    useUserProgressStore().byExamCode['TEST'] = {
      q3: { questionId: 'q3', attempts: 1, timesCorrect: 0, timesWrong: 1, flagged: true, lastSeenAt: 1 },
    }

    await replayWrong()

    expect(sessionStore().session).toMatchObject({
      certCode: 'TEST',
      mode: 'preparation',
      deadlineAt: undefined,
      flags: ['q3'],
      finished: false,
    })
    expect(sortedIds(sessionStore().session?.questions)).toEqual(['q1', 'q3'])
    expect(router.currentRoute.value.name).toBe('quiz-session')
  })

  describe.each(confirmationCases)('with an unfinished session $name', ({ certCode }) => {
    beforeEach(() => {
      sessionStore().session = makeSession(certCode, false)
    })

    it('asks for confirmation and leaves the session untouched', async () => {
      const wrapper = await replayWrong()

      expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(true)
      expect(sessionStore().session).toEqual(makeSession(certCode, false))
      expect(router.currentRoute.value.name).toBe('quiz-dashboard')
    })

    it('starts the replay once confirmed', async () => {
      const wrapper = await replayWrong()

      wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm')
      await flushPromises()

      expect(sortedIds(sessionStore().session?.questions)).toEqual(['q1', 'q3'])
      expect(router.currentRoute.value.name).toBe('quiz-session')
    })

    it('keeps the session and the page when cancelled', async () => {
      const wrapper = await replayWrong()

      wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('cancel')
      await flushPromises()

      expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false)
      expect(sessionStore().session).toEqual(makeSession(certCode, false))
      expect(router.currentRoute.value.name).toBe('quiz-dashboard')
    })
  })

  it('starts the replay without confirmation when the stored session is finished', async () => {
    sessionStore().session = makeSession('TEST', true)

    const wrapper = await replayWrong()

    expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false)
    expect(sortedIds(sessionStore().session?.questions)).toEqual(['q1', 'q3'])
  })

  describe('retired certs', () => {
    const testMeta = { exam: { ...activeCert.exam, code: 'TEST' }, questionCount: 1 }

    async function mountDashboard(certs: unknown[]) {
      bank.groups = [{ familyId: 'f', label: 'Family', certs }]
      await router.push('/certs/TEST')
      return mount(QuizDashboardView, { props: { certCode: 'TEST' }, global: { plugins: [pinia, router] } })
    }

    it('leaves a retired cert without user data out of the related certs', async () => {
      const wrapper = await mountDashboard([testMeta, activeCert, retiredCert])

      expect(wrapper.find('.related').text()).toContain(activeCert.exam.name)
      expect(wrapper.find('.related').text()).not.toContain(retiredCert.exam.name)
    })

    it('links to a new GitHub issue on a retired cert', async () => {
      const wrapper = await mountDashboard([{ ...testMeta, retiredAfter: retiredCert.retiredAfter }])

      expect(wrapper.find(`a[href="${links.repo}/issues/new"]`).exists()).toBe(true)
    })

    const { retiredAfter } = retiredCert

    it.each([
      { name: 'a retired cert', meta: { retiredAfter }, favorites: [], warns: true },
      { name: 'a retired favorite', meta: { retiredAfter }, favorites: ['TEST'], warns: false },
      { name: 'an active cert', meta: {}, favorites: [], warns: false },
    ])('warns before a reset that $name will leave the lists: $warns', async ({ meta, favorites, warns }) => {
      useUserFavoritesStore().certCodes = favorites
      const wrapper = await mountDashboard([{ ...testMeta, ...meta }])

      const reset = wrapper.findAll('button').find((button) => button.text() === texts.resetAll)
      await reset!.trigger('click')

      const message: string = wrapper.findComponent({ name: 'ConfirmModal' }).props('message')
      expect(message.includes(texts.hidesRetiredCert('TEST'))).toBe(warns)
    })

    it.each([
      { name: 'the only entry and no progress', entryIds: ['h1'], answered: false, warns: true },
      { name: 'the only entry but some progress', entryIds: ['h1'], answered: true, warns: false },
      { name: 'one of two entries', entryIds: ['h1', 'h2'], answered: false, warns: false },
    ])('warns before deleting $name: $warns', async ({ entryIds, answered, warns }) => {
      useUserFavoritesStore().certCodes = []
      useQuizHistoryStore().entries = entryIds.map((id) => ({ ...makeMergeEntry(id, 1, 2, {}), certCode: 'TEST' }))
      if (answered) useUserProgressStore().recordAnswer('TEST', 'q1', true)
      const wrapper = await mountDashboard([{ ...testMeta, retiredAfter }])

      wrapper.findComponent({ name: 'QuizHistoryList' }).vm.$emit('request-delete', 'h1')
      await wrapper.vm.$nextTick()

      const message: string = wrapper.findComponent({ name: 'ConfirmModal' }).props('message')
      expect(message.includes(texts.hidesRetiredCert('TEST'))).toBe(warns)
    })
  })
})
