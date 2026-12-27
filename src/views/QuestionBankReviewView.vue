<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useQuizLoader } from '../composables/useQuizLoader'
import { useQuizHistoryStore } from '../stores/quizHistory'
import { useUserProgressStore } from '../stores/userProgress'
import { texts } from '../texts/en'
import type { Question, QuestionAnswer } from '../types'
import QuestionReviewView from './QuestionReviewView.vue'

const props = defineProps<{
  certCode: string
  topic?: string
  themeGroup?: string
  themeValue?: string
}>()

const progressStore = useUserProgressStore()

const route = useRoute()
const { getCert, resolveQuestions } = useQuizLoader()
const historyStore = useQuizHistoryStore()

const cert = computed(() => getCert(props.certCode))
const entries = computed(() => historyStore.byCertCode(props.certCode))

const isTopicReview = computed(() => route.name === 'topic-review')
const isFlaggedReview = computed(() => route.name === 'flagged-review')
const isWrongReview = computed(() => route.name === 'wrong-review')
const filterValue = computed(() => props.topic ?? props.themeValue ?? '')
const themeGroup = computed(() => props.themeGroup ?? '')

const questions = computed((): Question[] => {
  const seen = new Set<string>()
  const result: Question[] = []
  const wrongIds = historyStore.wrongIds(props.certCode)
  const source: Question[] = isFlaggedReview.value
    ? cert.value?.questions ?? []
    : isWrongReview.value
      ? cert.value?.questions ?? []
      : entries.value.flatMap((entry) => resolveQuestions(props.certCode, entry.questionIds))
  for (const q of source) {
    const matches = isFlaggedReview.value
      ? progressStore.isFlagged(props.certCode, q.id)
      : isWrongReview.value
        ? wrongIds.has(q.id)
        : isTopicReview.value
          ? q.topic === filterValue.value
          : (q.themes?.[themeGroup.value] ?? []).includes(filterValue.value)
    if (matches && !seen.has(q.id)) {
      seen.add(q.id)
      result.push(q)
    }
  }
  return result
})

const answers = computed((): Record<string, QuestionAnswer> => {
  const result: Record<string, QuestionAnswer> = {}
  for (const entry of entries.value) {
    for (const [questionId, answer] of Object.entries(entry.answers)) {
      const current = result[questionId]
      if (questions.value.some((q) => q.id === questionId) && (!current || answer.answeredAt > current.answeredAt)) {
        result[questionId] = answer
      }
    }
  }
  return result
})

const title = computed(() =>
  isFlaggedReview.value
    ? texts.flaggedReviewTitle
    : isWrongReview.value
      ? texts.reviewWrongTitle
      : isTopicReview.value
        ? texts.topicReviewTitle(filterValue.value)
        : texts.themeReviewTitle(themeGroup.value, filterValue.value),
)

const questionsTitle = computed(() =>
  isFlaggedReview.value
    ? texts.flaggedQuestions
    : isWrongReview.value
      ? texts.reviewWrong
      : isTopicReview.value
        ? texts.questionsForTopic(filterValue.value)
        : texts.questionsForTheme(filterValue.value),
)
</script>

<template>
  <QuestionReviewView
    :questions="questions"
    :answers="answers"
    :cert="cert"
    :title="title"
    :questions-title="questionsTitle"
    :back-label="texts.goBackToDashboard"
    :back-route="{ name: 'quiz-dashboard', params: { certCode } }"
  />
</template>