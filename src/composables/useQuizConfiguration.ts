import { computed, reactive, ref, watch, type ComputedRef } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizSessionStore } from '../stores/quizSession'
import { useUserQuizDefaultsStore } from '../stores/userQuizDefaults'
import { useUserProgressStore } from '../stores/userProgress'
import { useQuizHistoryStore } from '../stores/quizHistory'
import type {
  CertBundle,
  Question,
  QuizConfig,
  QuizFormState,
  QuizMode,
  ReplayMode,
  ThemeGroupFilter,
  ThemeMatchMode,
  ThemeRegistry,
} from '../types'
import { clampCount } from '../utils/clampCount'
import { filterByReplay, filterByThemes, filterByTopics } from '../utils/filterPool'
import {
  buildDefaults,
  normalizeForm,
  sanitizeSnapshot,
  type DefaultsContext,
} from '../utils/quizDefaults'
import { sampleQuestions } from '../utils/sampling'

function emptyGroupFilters(themes: ThemeRegistry): Record<string, ThemeGroupFilter> {
  return Object.fromEntries(
    Object.keys(themes).map((group): [string, ThemeGroupFilter] => [group, { values: [], match: 'any' }]),
  )
}

export function useQuizConfiguration(
  certCode: ComputedRef<string>,
  cert: ComputedRef<CertBundle | undefined>,
  pool: ComputedRef<Question[]>,
) {
  const router = useRouter()
  const progressStore = useUserProgressStore()
  const historyStore = useQuizHistoryStore()
  const answeredIds = computed(() => historyStore.answeredIds(certCode.value))
  const wrongIds = computed(() => historyStore.wrongIds(certCode.value))
  const quizSessionStore = useQuizSessionStore()
  const defaultsStore = useUserQuizDefaultsStore()

  const mode = ref<QuizMode>('preparation')
  const replayMode = ref<ReplayMode>('all')
  const timerEnabled = ref(false)
  const timerMinutes = ref(cert.value?.exam.timeLimitMinutes ?? 1)
  const count = ref<number | 'all'>(cert.value?.exam.totalQuestions ?? 'all')
  const includeMatchMode = ref<ThemeMatchMode>('or')
  const includeGroups = reactive<Record<string, ThemeGroupFilter>>(
    emptyGroupFilters(cert.value?.themes ?? {}),
  )
  const excludeGroups = reactive<Record<string, ThemeGroupFilter>>(
    emptyGroupFilters(cert.value?.themes ?? {}),
  )
  const selectedTopics = ref<string[]>([])

  function currentContext(): DefaultsContext | undefined {
    const bundle = cert.value
    if (!bundle) return undefined
    return {
      cert: bundle,
      pool: pool.value,
      progress: progressStore.byExamCode[certCode.value] ?? {},
      answeredIds: answeredIds.value,
      wrongIds: wrongIds.value,
    }
  }

  function currentForm(): QuizFormState {
    return {
      mode: mode.value,
      replayMode: replayMode.value,
      count: count.value,
      timerEnabled: timerEnabled.value,
      timerMinutes: timerMinutes.value,
      includeMatchMode: includeMatchMode.value,
      includeGroups,
      excludeGroups,
      selectedTopics: selectedTopics.value,
    }
  }

  function replaceGroups(target: Record<string, ThemeGroupFilter>, source: Record<string, ThemeGroupFilter>) {
    for (const group of Object.keys(target)) delete target[group]
    Object.assign(target, source)
  }

  function applyForm(form: QuizFormState) {
    mode.value = form.mode
    replayMode.value = form.replayMode
    count.value = form.count
    timerEnabled.value = form.timerEnabled
    timerMinutes.value = form.timerMinutes
    includeMatchMode.value = form.includeMatchMode
    replaceGroups(includeGroups, form.includeGroups)
    replaceGroups(excludeGroups, form.excludeGroups)
    selectedTopics.value = form.selectedTopics
  }

  function applyDefaults() {
    const context = currentContext()
    if (!context) return
    const saved = defaultsStore.byExamCode[certCode.value]
    applyForm(saved ? sanitizeSnapshot(saved, context) : buildDefaults(context.cert))
    count.value = clampCount(count.value, matchingCount.value)
  }

  watch(certCode, applyDefaults)

  const hasSnapshot = computed(() => defaultsStore.byExamCode[certCode.value] !== undefined)

  const isSaved = computed(() => {
    const saved = defaultsStore.byExamCode[certCode.value]
    const context = currentContext()
    if (!saved || !context) return false
    return (
      JSON.stringify(normalizeForm(currentForm(), context)) ===
      JSON.stringify(normalizeForm(sanitizeSnapshot(saved, context), context))
    )
  })

  function saveDefaults() {
    const context = currentContext()
    if (context) replayMode.value = sanitizeSnapshot(currentForm(), context).replayMode
    defaultsStore.save(certCode.value, currentForm())
  }

  function clearDefaults() {
    defaultsStore.clear(certCode.value)
  }

  const availableTopics = computed(() => [...new Set(pool.value.map((question) => question.topic))])

  const selectedGroupCount = computed(
    () => Object.values(includeGroups).filter((group) => group.values.length > 0).length,
  )

  const filteredPool = computed(() =>
    filterByReplay(
      filterByTopics(
        filterByThemes(pool.value, includeGroups, includeMatchMode.value, excludeGroups),
        selectedTopics.value,
      ),
      replayMode.value,
      progressStore.byExamCode[certCode.value] ?? {},
      answeredIds.value,
      wrongIds.value,
    ),
  )

  const matchingCount = computed(() => filteredPool.value.length)

  watch([matchingCount, mode], ([max, currentMode]) => {
    if (currentMode === 'preparation') count.value = clampCount(count.value, max)
  })

  const replayModes: ReplayMode[] = ['all', 'wrong', 'flagged', 'wrongOrFlagged', 'unattempted']

  function replayPool(replay: ReplayMode): Question[] {
    const progress = progressStore.byExamCode[certCode.value] ?? {}
    return filterByReplay(pool.value, replay, progress, answeredIds.value, wrongIds.value)
  }

  const examReplayCounts = computed(
    () => Object.fromEntries(replayModes.map((replay) => [replay, replayPool(replay).length])) as Record<ReplayMode, number>,
  )

  const examReplayAvailability = computed(() => {
    const required = cert.value?.exam.totalQuestions ?? 0
    return Object.fromEntries(
      replayModes.map((replay) => [replay, examReplayCounts.value[replay] >= required]),
    ) as Record<ReplayMode, boolean>
  })

  const poolWith = (
    include: Record<string, ThemeGroupFilter>,
    exclude: Record<string, ThemeGroupFilter>,
  ): Question[] =>
    filterByReplay(
      filterByTopics(
        filterByThemes(pool.value, include, includeMatchMode.value, exclude),
        selectedTopics.value,
      ),
      replayMode.value,
      progressStore.byExamCode[certCode.value] ?? {},
      answeredIds.value,
      wrongIds.value,
    )

  const poolFor = (include: Record<string, ThemeGroupFilter>): Question[] =>
    poolWith(include, excludeGroups)

  const includeDisabledValues = computed(() => {
    const result: Record<string, string[]> = {}
    const currentCount = matchingCount.value
    const orMode = includeMatchMode.value === 'or'
    for (const group of Object.keys(includeGroups)) {
      const selected = includeGroups[group].values
      const disabled: string[] = []
      const otherInclude = { ...includeGroups }
      delete otherInclude[group]
      const compatible = orMode ? poolWith({}, excludeGroups) : poolFor(otherInclude)
      const compatiblePresent = new Set(
        compatible.flatMap((question) => question.themes?.[group] ?? []),
      )
      const poolPresent = new Set(
        pool.value.flatMap((question) => question.themes?.[group] ?? []),
      )
      for (const value of cert.value?.themes[group] ?? []) {
        if (selected.includes(value)) continue
        if (excludeGroups[group]?.values.includes(value)) {
          disabled.push(value)
          continue
        }
        if (poolPresent.has(value) && !compatiblePresent.has(value)) {
          disabled.push(value)
          continue
        }
        if (currentCount > 0) {
          const hypothetical = {
            ...otherInclude,
            [group]: {
              values: [...selected, value],
              match: includeGroups[group].match,
            },
          }
          if (poolFor(hypothetical).length === 0) disabled.push(value)
        }
      }
      result[group] = disabled
    }
    return result
  })

  const excludeDisabledValues = computed(() => {
    const result: Record<string, string[]> = {}
    const currentCount = matchingCount.value
    for (const group of Object.keys(excludeGroups)) {
      const selected = excludeGroups[group].values
      const disabled: string[] = []
      const otherExclude = { ...excludeGroups }
      delete otherExclude[group]
      const compatible = poolWith(includeGroups, otherExclude)
      const compatiblePresent = new Set(
        compatible.flatMap((question) => question.themes?.[group] ?? []),
      )
      const poolPresent = new Set(
        pool.value.flatMap((question) => question.themes?.[group] ?? []),
      )
      for (const value of cert.value?.themes[group] ?? []) {
        if (selected.includes(value)) continue
        if (includeGroups[group]?.values.includes(value)) {
          disabled.push(value)
          continue
        }
        if (poolPresent.has(value) && !compatiblePresent.has(value)) {
          disabled.push(value)
          continue
        }
        if (currentCount > 0) {
          const hypothetical = {
            ...otherExclude,
            [group]: {
              values: [...selected, value],
              match: excludeGroups[group].match,
            },
          }
          if (poolWith(includeGroups, hypothetical).length === 0) disabled.push(value)
        }
      }
      result[group] = disabled
    }
    return result
  })

  // Theme-only pool (no replay filter), reused to compute replay- and topic-
  // disabled values without mutating the active replay mode.
  const themeFilteredPool = computed(() =>
    filterByThemes(pool.value, includeGroups, includeMatchMode.value, excludeGroups),
  )

  // Replay modes that would leave zero matches given the current theme/topic/
  // exclude filters. The currently selected mode is never disabled so the user
  // can always switch away from a zero-match state.
  const prepReplayDisabled = computed(() => {
    const result: Record<ReplayMode, boolean> = Object.fromEntries(
      replayModes.map((replay) => [replay, false]),
    ) as Record<ReplayMode, boolean>
    if (mode.value !== 'preparation') return result
    const base = filterByTopics(themeFilteredPool.value, selectedTopics.value)
    const progress = progressStore.byExamCode[certCode.value] ?? {}
    for (const replay of replayModes) {
      if (replay === replayMode.value) continue
      result[replay] = filterByReplay(base, replay, progress, answeredIds.value, wrongIds.value).length === 0
    }
    return result
  })

  // Topics that would leave zero matches if they were the only topic selected,
  // given the current theme/replay/exclude filters. A selected topic is never
  // disabled so the user can always uncheck it to recover.
  const topicDisabledValues = computed(() => {
    const result: string[] = []
    const progress = progressStore.byExamCode[certCode.value] ?? {}
    for (const topic of availableTopics.value) {
      if (selectedTopics.value.includes(topic)) continue
      const count = filterByReplay(
        filterByTopics(themeFilteredPool.value, [topic]),
        replayMode.value,
        progress,
        answeredIds.value,
        wrongIds.value,
      ).length
      if (count === 0) result.push(topic)
    }
    return result
  })

  watch([mode, examReplayAvailability], () => {
    if (mode.value === 'exam' && !examReplayAvailability.value[replayMode.value]) {
      replayMode.value = 'all'
    }
  })

  const canStart = computed(() =>
    mode.value === 'exam' ? examReplayAvailability.value[replayMode.value] : matchingCount.value > 0,
  )

  async function startQuiz() {
    const isExam = mode.value === 'exam'
    const exam = cert.value?.exam
    const questions = isExam
      ? sampleQuestions(replayPool(replayMode.value), exam?.totalQuestions ?? 'all', exam?.weights)
      : sampleQuestions(filteredPool.value, count.value, exam?.weights)
    const initialFlags = questions
      .filter((q) => progressStore.isFlagged(certCode.value, q.id))
      .map((q) => q.id)
    const config: QuizConfig = isExam
      ? {
          certCode: certCode.value,
          mode: mode.value,
          includeMatchMode: 'or',
          replayMode: replayMode.value,
          count: exam?.totalQuestions ?? 'all',
        }
      : {
          certCode: certCode.value,
          mode: mode.value,
          includeThemes: includeGroups,
          includeMatchMode: includeMatchMode.value,
          excludeThemes: excludeGroups,
          topics: selectedTopics.value,
          replayMode: replayMode.value,
          count: count.value,
        }
    const timeLimitMinutes = isExam
      ? exam?.timeLimitMinutes
      : timerEnabled.value
        ? timerMinutes.value
        : undefined
    quizSessionStore.startSession(certCode.value, config, questions, timeLimitMinutes, initialFlags)
    await router.push({ name: 'quiz-session', params: { certCode: certCode.value } })
  }

  applyDefaults()

  return {
    mode,
    replayMode,
    timerEnabled,
    timerMinutes,
    count,
    includeMatchMode,
    includeGroups,
    excludeGroups,
    selectedTopics,
    availableTopics,
    selectedGroupCount,
    matchingCount,
    examReplayCounts,
    examReplayAvailability,
    includeDisabledValues,
    excludeDisabledValues,
    prepReplayDisabled,
    topicDisabledValues,
    canStart,
    startQuiz,
    hasSnapshot,
    isSaved,
    saveDefaults,
    resetToDefaults: applyDefaults,
    clearDefaults,
  }
}