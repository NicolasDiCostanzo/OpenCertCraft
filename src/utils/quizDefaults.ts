import type {
  CertBundle,
  Question,
  QuestionProgress,
  QuizFormState,
  ReplayMode,
  ThemeGroupFilter,
  ThemeRegistry,
} from '../types'
import { clampCount } from './clampCount'
import { filterByReplay, filterByThemes, filterByTopics } from './filterPool'

export type DefaultsCert = Pick<CertBundle, 'themes' | 'exam'>

export interface DefaultsContext {
  cert: DefaultsCert
  pool: readonly Question[]
  progress: Record<string, QuestionProgress>
  answeredIds: ReadonlySet<string>
  wrongIds: ReadonlySet<string>
}

const MIN_TIMER_MINUTES = 1
const MAX_TIMER_MINUTES = 9999

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

const isCount = (value: unknown): value is number | 'all' =>
  value === 'all' || (typeof value === 'number' && Number.isFinite(value))

function emptyGroups(themes: ThemeRegistry): Record<string, ThemeGroupFilter> {
  return Object.fromEntries(
    Object.keys(themes).map((group): [string, ThemeGroupFilter] => [group, { values: [], match: 'any' }]),
  )
}

function sanitizeGroups(raw: unknown, themes: ThemeRegistry): Record<string, ThemeGroupFilter> {
  const source = isRecord(raw) ? raw : {}
  return Object.fromEntries(
    Object.entries(themes).map(([group, declared]): [string, ThemeGroupFilter] => {
      const entry = source[group]
      if (!isRecord(entry)) return [group, { values: [], match: 'any' }]
      const values = Array.isArray(entry.values)
        ? entry.values.filter((value): value is string => typeof value === 'string' && declared.includes(value))
        : []
      return [group, { values, match: oneOf(entry.match, ['any', 'all'], 'any') }]
    }),
  )
}

function sanitizeTopics(raw: unknown, pool: readonly Question[]): string[] {
  if (!Array.isArray(raw)) return []
  const known = new Set(pool.map((question) => question.topic))
  return raw.filter((topic): topic is string => typeof topic === 'string' && known.has(topic))
}

function filteredCount(form: QuizFormState, context: DefaultsContext): number {
  return filterByReplay(
    filterByTopics(
      filterByThemes(context.pool, form.includeGroups, form.includeMatchMode, form.excludeGroups),
      form.selectedTopics,
    ),
    form.replayMode,
    context.progress,
    context.answeredIds,
    context.wrongIds,
  ).length
}

function resolveReplayMode(form: QuizFormState, context: DefaultsContext): ReplayMode {
  if (form.replayMode === 'all') return 'all'
  const available =
    form.mode === 'exam'
      ? filterByReplay(context.pool, form.replayMode, context.progress, context.answeredIds, context.wrongIds).length >=
        context.cert.exam.totalQuestions
      : filteredCount(form, context) > 0
  return available ? form.replayMode : 'all'
}

export function buildDefaults(cert: DefaultsCert): QuizFormState {
  return {
    mode: 'preparation',
    replayMode: 'all',
    count: cert.exam.totalQuestions,
    timerEnabled: false,
    timerMinutes: cert.exam.timeLimitMinutes,
    includeMatchMode: 'or',
    includeGroups: emptyGroups(cert.themes),
    excludeGroups: emptyGroups(cert.themes),
    selectedTopics: [],
  }
}

export function sanitizeSnapshot(raw: unknown, context: DefaultsContext): QuizFormState {
  const defaults = buildDefaults(context.cert)
  const source = isRecord(raw) ? raw : {}
  const draft: QuizFormState = {
    mode: oneOf(source.mode, ['preparation', 'exam'], defaults.mode),
    replayMode: oneOf(source.replayMode, ['all', 'wrong', 'flagged', 'wrongOrFlagged', 'unattempted'], defaults.replayMode),
    count: isCount(source.count) ? source.count : defaults.count,
    timerEnabled: source.timerEnabled === true,
    timerMinutes:
      typeof source.timerMinutes === 'number' && Number.isFinite(source.timerMinutes)
        ? Math.min(MAX_TIMER_MINUTES, Math.max(MIN_TIMER_MINUTES, Math.floor(source.timerMinutes)))
        : defaults.timerMinutes,
    includeMatchMode: oneOf(source.includeMatchMode, ['and', 'or'], defaults.includeMatchMode),
    includeGroups: sanitizeGroups(source.includeGroups, context.cert.themes),
    excludeGroups: sanitizeGroups(source.excludeGroups, context.cert.themes),
    selectedTopics: sanitizeTopics(source.selectedTopics, context.pool),
  }
  const withReplay = { ...draft, replayMode: resolveReplayMode(draft, context) }
  return { ...withReplay, count: clampCount(withReplay.count, filteredCount(withReplay, context)) }
}

function normalizeGroups(
  groups: Record<string, ThemeGroupFilter>,
  themes: ThemeRegistry,
): Record<string, ThemeGroupFilter> {
  return Object.fromEntries(
    Object.keys(themes).map((group): [string, ThemeGroupFilter] => {
      const entry = groups[group]
      return [group, { values: [...(entry?.values ?? [])].sort(), match: entry?.match ?? 'any' }]
    }),
  )
}

export function normalizeForm(form: QuizFormState, context: DefaultsContext): QuizFormState {
  const normalized: QuizFormState = {
    mode: form.mode,
    replayMode: form.replayMode,
    count: form.count,
    timerEnabled: form.timerEnabled,
    timerMinutes: form.timerMinutes,
    includeMatchMode: form.includeMatchMode,
    includeGroups: normalizeGroups(form.includeGroups, context.cert.themes),
    excludeGroups: normalizeGroups(form.excludeGroups, context.cert.themes),
    selectedTopics: [...form.selectedTopics].sort(),
  }
  return { ...normalized, count: clampCount(normalized.count, filteredCount(normalized, context)) }
}
