import type { QuizFormState, ThemeGroupFilter } from '../../types'

export const groupsOf = (
  services: string[] = [],
  concepts: string[] = [],
): Record<string, ThemeGroupFilter> => ({
  services: { values: services, match: 'any' },
  concepts: { values: concepts, match: 'any' },
})

export const builtinForm: QuizFormState = {
  mode: 'preparation',
  replayMode: 'all',
  count: 10,
  timerEnabled: false,
  timerMinutes: 30,
  includeMatchMode: 'or',
  includeGroups: groupsOf(),
  excludeGroups: groupsOf(),
  selectedTopics: [],
}

export const savedForm: QuizFormState = {
  mode: 'preparation',
  replayMode: 'wrong',
  count: 5,
  timerEnabled: true,
  timerMinutes: 15,
  includeMatchMode: 'and',
  includeGroups: groupsOf(['lambda']),
  excludeGroups: groupsOf(['s3']),
  selectedTopics: ['Security'],
}

export const entryOf = (form: unknown) => ({ ...(form as object), updatedAt: 1_700_000_000_000 })

export interface InitCase {
  name: string
  saved: unknown
  expected: QuizFormState
}

export const initCases: InitCase[] = [
  { name: 'applies the built-in defaults when nothing is saved', saved: undefined, expected: builtinForm },
  { name: 'restores a valid snapshot', saved: savedForm, expected: savedForm },
  {
    name: 'drops unknown theme values and topics',
    saved: { ...savedForm, includeGroups: groupsOf(['lambda', 'gone']), selectedTopics: ['Security', 'Gone'] },
    expected: savedForm,
  },
  {
    name: 'clamps a count above the filtered pool',
    saved: { ...savedForm, replayMode: 'all', includeGroups: groupsOf(['s3']), excludeGroups: groupsOf(), selectedTopics: [], count: 100 },
    expected: { ...savedForm, replayMode: 'all', includeGroups: groupsOf(['s3']), excludeGroups: groupsOf(), selectedTopics: [], count: 20 },
  },
  {
    name: 'falls back to replay all when the saved replay mode matches nothing',
    saved: { ...savedForm, replayMode: 'flagged' },
    expected: { ...savedForm, replayMode: 'all' },
  },
  {
    name: 'exam: keeps a replay mode that can fill the exam',
    saved: { ...savedForm, mode: 'exam', replayMode: 'wrong' },
    expected: { ...savedForm, mode: 'exam', replayMode: 'wrong' },
  },
  {
    name: 'exam: falls back to replay all when it cannot fill the exam',
    saved: { ...savedForm, mode: 'exam', replayMode: 'flagged' },
    expected: { ...savedForm, mode: 'exam', replayMode: 'all' },
  },
  {
    name: 'ignores a malformed snapshot',
    saved: { includeGroups: null, selectedTopics: 'Security', count: 'many' },
    expected: builtinForm,
  },
]

export interface CountCase {
  name: string
  count: number | 'all'
  change: { replayMode?: QuizFormState['replayMode']; selectedTopics?: string[]; includeServices?: string[] }
  expected: number | 'all'
}

export const countCases: CountCase[] = [
  { name: 'lowers the count to the replay pool', count: 15, change: { replayMode: 'flagged' }, expected: 3 },
  { name: 'lowers the count to the topic pool', count: 30, change: { selectedTopics: ['Security'] }, expected: 20 },
  { name: 'keeps a count that still fits', count: 5, change: { replayMode: 'wrong' }, expected: 5 },
  {
    name: 'turns the count into all when nothing matches',
    count: 5,
    change: { replayMode: 'flagged', includeServices: ['lambda'] },
    expected: 'all',
  },
  { name: 'leaves all as is', count: 'all', change: { replayMode: 'flagged' }, expected: 'all' },
]

export interface SaveStateCase {
  name: string
  saved: unknown
  edit?: 'timer' | 'timerAndBack' | 'reorderValues'
  hasSnapshot: boolean
  isSaved: boolean
}

export const orderedForm: QuizFormState = {
  ...savedForm,
  replayMode: 'all',
  includeGroups: groupsOf(['lambda', 's3']),
  excludeGroups: groupsOf(),
  selectedTopics: [],
}

export const saveStateCases: SaveStateCase[] = [
  { name: 'no snapshot', saved: undefined, hasSnapshot: false, isSaved: false },
  { name: 'a snapshot equal to the form', saved: savedForm, hasSnapshot: true, isSaved: true },
  { name: 'a field edited after load', saved: savedForm, edit: 'timer', hasSnapshot: true, isSaved: false },
  { name: 'a field edited and then reverted', saved: savedForm, edit: 'timerAndBack', hasSnapshot: true, isSaved: true },
  { name: 'theme values selected in another order', saved: orderedForm, edit: 'reorderValues', hasSnapshot: true, isSaved: true },
  {
    name: 'a snapshot whose count was clamped on load',
    saved: { ...savedForm, replayMode: 'all', includeGroups: groupsOf(['s3']), excludeGroups: groupsOf(), selectedTopics: [], count: 100 },
    hasSnapshot: true,
    isSaved: true,
  },
  {
    name: 'a snapshot whose stale values were dropped on load',
    saved: { ...savedForm, includeGroups: groupsOf(['lambda', 'gone']), selectedTopics: ['Security', 'Gone'] },
    hasSnapshot: true,
    isSaved: true,
  },
]
