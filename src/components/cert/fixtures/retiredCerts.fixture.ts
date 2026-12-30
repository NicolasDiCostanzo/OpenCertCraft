import { useQuizHistoryStore } from '../../../stores/quizHistory'
import { useUserFavoritesStore } from '../../../stores/userFavorites'
import { useUserProgressStore } from '../../../stores/userProgress'
import type { CertBundleMeta } from '../../../types'
import { makeMergeEntry } from '../../../utils/fixtures/historyEntries.fixture'

function makeMeta(code: string, name: string): CertBundleMeta {
  return {
    exam: {
      name,
      code,
      totalQuestions: 60,
      timeLimitMinutes: 120,
      passingScore: { passingScore: 720, scale: 1000 },
    },
    questionCount: 100,
  }
}

export const activeCert = makeMeta('NEW-1', 'Current Architect')

export const retiredCert: CertBundleMeta = {
  ...makeMeta('OLD-1', 'Former Architect'),
  retiredAfter: '2027-06-30',
  replacedBy: activeCert.exam.code,
}

export const retiredNamesake: CertBundleMeta = {
  ...retiredCert,
  exam: { ...retiredCert.exam, name: activeCert.exam.name },
}

export const userDataCases: { name: string; seed: () => void }[] = [
  {
    name: 'history',
    seed: () => {
      useQuizHistoryStore().entries = [
        { ...makeMergeEntry('h1', 1, 2, { q1: [true, 1] }), certCode: retiredCert.exam.code },
      ]
    },
  },
  {
    name: 'progress',
    seed: () => {
      useUserProgressStore().byExamCode = {
        [retiredCert.exam.code]: {
          q1: { questionId: 'q1', attempts: 1, timesCorrect: 1, timesWrong: 0, flagged: false, lastSeenAt: 1 },
        },
      }
    },
  },
  {
    name: 'favorite',
    seed: () => {
      useUserFavoritesStore().certCodes = [retiredCert.exam.code]
    },
  },
]

export const displayedActive: CertBundleMeta = { ...activeCert, displayCode: 'FLAGSHIP' }

export const displayedRetired: CertBundleMeta = { ...retiredNamesake, displayCode: 'LEGACY' }
