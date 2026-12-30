<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizLoader } from '../composables/useQuizLoader'
import { useQuizHistoryStore } from '../stores/quizHistory'
import { useQuizSessionStore } from '../stores/quizSession'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { useUserPreferencesStore } from '../stores/userPreferences'
import { useUserProgressStore } from '../stores/userProgress'
import { texts } from '../texts/en'
import type { Question, QuizConfig } from '../types'
import { passingScorePercent } from '../utils/examDisplay'
import { countOverlappingQuestions, InvalidMergeSourcesError, mergeHistoryEntries } from '../utils/mergeHistory'
import { pickSampleQuestions, SAMPLE_QUESTION_COUNT } from '../utils/sampleQuestions'
import { sampleQuestions as shuffleQuestions } from '../utils/sampling'
import { breakdownByThemeAllTime, breakdownByTopicAllTime } from '../utils/scoreBreakdown'

import CertFact from '../components/cert/CertFact.vue'
import ExamFacts from '../components/cert/ExamFacts.vue'
import MockExamTip from '../components/cert/MockExamTip.vue'
import RetirementNotice from '../components/cert/RetirementNotice.vue'
import RetirementWarning from '../components/cert/RetirementWarning.vue'
import SampleQuestions from '../components/cert/SampleQuestions.vue'
import QuizHistoryList from '../components/history/QuizHistoryList.vue'
import ReviewBreakdown from '../components/review/ReviewBreakdown.vue'
import ConfirmModal from '../components/ui/ConfirmModal.vue'
import PrimaryButton from '../components/ui/PrimaryButton.vue'
import SecondaryButton from '../components/ui/SecondaryButton.vue'
import { useAccount } from '../composables/useAccount'
import { useCertListing } from '../composables/useCertListing'

const props = defineProps<{
  certCode: string
}>()

const router = useRouter()
const { getCert, groupedCerts } = useQuizLoader()
const { pushLocalData } = useAccount()
const historyStore = useQuizHistoryStore()
const progressStore = useUserProgressStore()
const sessionStore = useQuizSessionStore()
const preferences = useUserPreferencesStore()
const favoritesStore = useUserFavoritesStore()
const { codeLabel, hasProgress, isListed, displayName } = useCertListing()

const cert = computed(() => getCert(props.certCode))
const entries = computed(() => historyStore.byCertCode(props.certCode))

const allTimeCorrect = computed(() => historyStore.allTimeCorrect(props.certCode))
const allTimeAttempted = computed(() => historyStore.allTimeAttempted(props.certCode))
const allTimePercent = computed(() =>
  allTimeAttempted.value === 0 ? 0 : Math.round((allTimeCorrect.value / allTimeAttempted.value) * 100),
)

const topicBreakdown = computed(() => breakdownByTopicAllTime(entries.value, cert.value?.questions ?? []))
const themeGroups = computed(() => Object.keys(cert.value?.themes ?? {}))
const themeBreakdown = computed(() => breakdownByThemeAllTime(entries.value, themeGroups.value, cert.value?.questions ?? []))

const hasFlaggedQuestions = computed(() => progressStore.hasFlagged(props.certCode))
const flaggedIds = computed(() =>
  (cert.value?.questions ?? []).filter((q) => progressStore.isFlagged(props.certCode, q.id)).map((q) => q.id),
)
const hasWrongQuestions = computed(() => {
  const wrongIds = historyStore.wrongIds(props.certCode)
  return (cert.value?.questions ?? []).some((q) => wrongIds.has(q.id))
})

const passingPercent = computed(() => {
  const ps = cert.value?.exam.passingScore
  return ps ? passingScorePercent(ps) : 0
})

const sampleQuestions = computed(() => pickSampleQuestions(cert.value?.questions ?? [], SAMPLE_QUESTION_COUNT))
const familyCerts = computed(
  () => groupedCerts.find((group) => group.certs.some((meta) => meta.exam.code === props.certCode))?.certs ?? [],
)
const certMeta = computed(() => familyCerts.value.find((meta) => meta.exam.code === props.certCode))
const dismissedRetiredAfter = computed(() => {
  const retiredAfter = certMeta.value?.retiredAfter
  return retiredAfter && preferences.isRetirementDismissed(props.certCode, retiredAfter) ? retiredAfter : undefined
})
const relatedCerts = computed(() =>
  familyCerts.value.filter((meta) => meta.exam.code !== props.certCode && isListed(meta)),
)

function withRetirementWarning(message: string, removesAllData: boolean): string {
  const hidesCert = removesAllData && certMeta.value?.retiredAfter && !favoritesStore.isFavorite(props.certCode)
  return hidesCert ? `${message} ${texts.hidesRetiredCert(codeLabel(props.certCode))}` : message
}

const deleteMessage = computed(() =>
  withRetirementWarning(texts.deleteQuizMessage, entries.value.length === 1 && !hasProgress(props.certCode)),
)
const resetMessage = computed(() => withRetirementWarning(texts.resetAllMessage, true))

const deleteTargetId = ref<string | null>(null)
const showResetModal = ref(false)
const pendingReplay = ref<Question[] | null>(null)
const abandonedCertCode = computed(() => {
  const sessionCert = sessionStore.currentSession?.certCode
  return sessionCert && sessionCert !== props.certCode ? sessionCert : undefined
})

const selecting = ref(false)
const selectedIds = ref<string[]>([])
const showMergeModal = ref(false)
const mergeError = ref<string | null>(null)

const canMerge = computed(() => entries.value.filter((e) => e.mode === 'preparation').length >= 2)
const selectedEntries = computed(() => entries.value.filter((e) => selectedIds.value.includes(e.id)))
const mergeOverlap = computed(() => countOverlappingQuestions(selectedEntries.value))

function toggleSelect(id: string) {
  mergeError.value = null
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((selectedId) => selectedId !== id)
    : [...selectedIds.value, id]
}

function stopSelecting() {
  selecting.value = false
  selectedIds.value = []
  showMergeModal.value = false
  mergeError.value = null
}

function confirmMerge() {
  const sources = selectedEntries.value
  if (!cert.value || sources.length < 2) return
  mergeError.value = null
  let merged
  try {
    merged = mergeHistoryEntries(sources, cert.value.questions, cert.value.exam, crypto.randomUUID())
  } catch (error) {
    if (!(error instanceof InvalidMergeSourcesError)) throw error
    mergeError.value = texts.mergeInvalidDates
    showMergeModal.value = false
    return
  }
  historyStore.replaceWithMerged(sources.map((e) => e.id), merged)
  stopSelecting()
  void pushLocalData()
}

function requestDelete(id: string) {
  deleteTargetId.value = id
}

function confirmDelete() {
  if (deleteTargetId.value) {
    historyStore.deleteById(deleteTargetId.value)
    selectedIds.value = selectedIds.value.filter((id) => id !== deleteTargetId.value)
    deleteTargetId.value = null
    void pushLocalData()
  }
}

function confirmReset() {
  historyStore.resetByCertCode(props.certCode)
  progressStore.resetByCertCode(props.certCode)
  showResetModal.value = false
  void pushLocalData()
}

function startQuiz() {
  router.push({ name: 'quiz-configure', params: { certCode: props.certCode } })
}

function goHome() {
  router.push({ name: 'cert-selector' })
}

function replay(questions: Question[]) {
  const session = sessionStore.currentSession
  if (session && !session.finished) pendingReplay.value = questions
  else void startReplay(questions)
}

function confirmReplay() {
  const questions = pendingReplay.value
  pendingReplay.value = null
  if (questions) void startReplay(questions)
}

async function startReplay(questions: Question[]) {
  const config: QuizConfig = {
    certCode: props.certCode,
    mode: 'preparation',
    includeMatchMode: 'or',
    replayMode: 'all',
    count: 'all',
  }
  const shuffled = shuffleQuestions(questions, 'all')
  const initialFlags = shuffled.filter((q) => progressStore.isFlagged(props.certCode, q.id)).map((q) => q.id)
  sessionStore.startSession(props.certCode, config, shuffled, undefined, initialFlags)
  await router.push({ name: 'quiz-session', params: { certCode: props.certCode } })
}

function reviewEntry(entryId: string) {
  router.push({ name: 'quiz-history-review', params: { certCode: props.certCode, entryId } })
}

function reviewTopic(topic: string) {
  router.push({ name: 'topic-review', params: { certCode: props.certCode, topic } })
}

function reviewTheme(group: string, value: string) {
  router.push({ name: 'theme-review', params: { certCode: props.certCode, themeGroup: group, themeValue: value } })
}

function reviewFlagged() {
  router.push({ name: 'flagged-review', params: { certCode: props.certCode } })
}

function reviewWrong() {
  router.push({ name: 'wrong-review', params: { certCode: props.certCode } })
}
</script>

<template>
  <div v-if="cert" class="dashboard">
    <RetirementWarning v-if="certMeta" :certs="[certMeta]" />
    <header class="dashboard__header">
      <div class="header-buttons">
        <PrimaryButton size="sm" @click="goHome">{{ texts.toCertsList }}</PrimaryButton>
        <PrimaryButton size="sm" @click="startQuiz">{{ texts.startQuizCta }}</PrimaryButton>
      </div>
      <h1>{{ texts.seoCertHeading(cert.exam.name, codeLabel(cert.exam.code)) }}</h1>
      <RetirementNotice v-if="dismissedRetiredAfter" :retired-after="dismissedRetiredAfter" contact />
    </header>

    <section class="all-time">
      <div class="all-time-stats">
        <div class="stat">
          <span class="stat-value">{{ entries.length }}</span>
          <span class="stat-label">{{ texts.quizzesTaken }}</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ allTimePercent }}%</span>
          <span class="stat-label">{{ texts.overallAccuracy }}</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ allTimeCorrect }} / {{ allTimeAttempted }}</span>
          <span class="stat-label">{{ texts.correctAnswers }}</span>
        </div>
      </div>
    </section>

    <MockExamTip v-if="entries.length === 0" />

    <details class="about">
      <summary>
        <h2>{{ texts.aboutExamTitle(codeLabel(cert.exam.code)) }}</h2>
      </summary>
      <div class="about__body">
        <p v-if="cert.exam.overview" class="about__overview">{{ cert.exam.overview }}</p>
        <a v-if="cert.exam.officialUrl" class="about__guide" :href="cert.exam.officialUrl" target="_blank" rel="noopener noreferrer">
          {{ texts.officialGuideLabel }}
        </a>
        <ExamFacts :exam="cert.exam">
          <CertFact :label="texts.questionBankLabel" :value="texts.questionBankValue(cert.questions.length)" />
        </ExamFacts>
        <SampleQuestions :questions="sampleQuestions" />
      </div>
    </details>

    <ReviewBreakdown
      v-if="entries.length > 0 || hasFlaggedQuestions || hasWrongQuestions"
      :topic-breakdown="topicBreakdown"
      :theme-breakdown="themeBreakdown"
      :theme-groups="themeGroups"
      :passing-percent="passingPercent"
      :show-review-button="true"
      :has-flagged-questions="hasFlaggedQuestions"
      :has-wrong-questions="hasWrongQuestions"
      @review-topic="reviewTopic"
      @review-theme="reviewTheme"
      @review-flagged="reviewFlagged"
      @review-wrong="reviewWrong"
    />

    <section class="history-section">
      <div class="history-header">
        <h2 v-if="entries.length > 0">{{ texts.quizHistory }}</h2>
        <div class="history-actions">
          <template v-if="selecting">
            <SecondaryButton
              size="sm"
              class="merge-confirm-btn"
              :disabled="selectedEntries.length < 2"
              @click="showMergeModal = true"
            >
              {{ texts.mergeSelected(selectedEntries.length) }}
            </SecondaryButton>
            <SecondaryButton size="sm" class="merge-cancel-btn" @click="stopSelecting">
              {{ texts.cancel }}
            </SecondaryButton>
          </template>
          <template v-else>
            <SecondaryButton v-if="canMerge" size="sm" class="merge-btn" @click="selecting = true">
              {{ texts.mergeQuizzes }}
            </SecondaryButton>
            <SecondaryButton
              v-if="entries.length > 0"
              size="sm"
              danger
              @click="showResetModal = true"
            >
              {{ texts.resetAll }}
            </SecondaryButton>
          </template>
        </div>
      </div>
      <p v-if="mergeError" class="merge-error" role="alert">{{ mergeError }}</p>
      <QuizHistoryList
        :entries="entries"
        :questions="cert.questions"
        :flagged-ids="flaggedIds"
        :selecting="selecting"
        :selected-ids="selectedIds"
        @request-delete="requestDelete"
        @review="reviewEntry"
        @replay="replay"
        @toggle-select="toggleSelect"
      />
    </section>

    <section v-if="relatedCerts.length > 0" class="related">
      <h2>{{ texts.relatedCertsTitle }}</h2>
      <ul class="related__list">
        <li v-for="meta in relatedCerts" :key="meta.exam.code">
          <RouterLink :to="{ name: 'quiz-dashboard', params: { certCode: meta.exam.code } }">
            {{ displayName(meta.exam, props.certCode) }}
          </RouterLink>
        </li>
      </ul>
    </section>

    <ConfirmModal
      v-if="deleteTargetId"
      :title="texts.deleteQuizTitle"
      :message="deleteMessage"
      :confirm-label="texts.delete"
      :cancel-label="texts.cancel"
      @confirm="confirmDelete"
      @cancel="deleteTargetId = null"
    />

    <ConfirmModal
      v-if="pendingReplay"
      :title="texts.replayConfirmTitle"
      :message="texts.replayConfirmMessage(abandonedCertCode && codeLabel(abandonedCertCode))"
      :confirm-label="texts.replayStart"
      :cancel-label="texts.cancel"
      @confirm="confirmReplay"
      @cancel="pendingReplay = null"
    />

    <ConfirmModal
      v-if="showMergeModal"
      :title="texts.mergeQuizzesTitle"
      :message="texts.mergeQuizzesMessage(selectedEntries.length, mergeOverlap)"
      :confirm-label="texts.mergeQuizzes"
      :cancel-label="texts.cancel"
      @confirm="confirmMerge"
      @cancel="showMergeModal = false"
    />

    <ConfirmModal
      v-if="showResetModal"
      :title="texts.resetAllTitle"
      :message="resetMessage"
      :confirm-label="texts.resetAll"
      :cancel-label="texts.cancel"
      @confirm="confirmReset"
      @cancel="showResetModal = false"
    />
  </div>
</template>

<style scoped>
.about {
  margin: 32px 0;
  padding: 0 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--surface);
  text-align: left;
}

.about > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  list-style: none;
  cursor: pointer;
}

.about > summary::-webkit-details-marker {
  display: none;
}

.about > summary::after {
  content: '▼';
  font-size: 12px;
  color: var(--text);
  transition: transform 0.2s ease;
}

.about[open] > summary {
  border-bottom: 1px solid var(--border);
}

.about[open] > summary::after {
  transform: rotate(180deg);
}

.about h2 {
  margin: 0;
  font-size: 18px;
  color: var(--text-h);
}

.about__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 0;
}

.about__overview {
  margin: 0;
  line-height: 1.55;
  color: var(--text);
}

.about__guide {
  align-self: flex-start;
  font-weight: 600;
  color: var(--text-h);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.about__guide::after {
  content: ' ↗';
}

.about__guide:hover {
  text-decoration-thickness: 2px;
}

.related {
  text-align: left;
}

.related h2 {
  margin: 0 0 8px;
  font-size: 18px;
  color: var(--text-h);
}

.related__list {
  margin: 0;
  padding-left: 20px;
}

.related__list a {
  color: var(--text-h);
  text-underline-offset: 3px;
}

.dashboard {
  padding: 24px 16px 48px;
}

.dashboard__header {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.header-buttons {
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.dashboard__header h1 {
  margin: 0;
  font-size: 24px;
  color: var(--text-h);
  flex: 1;
  text-align: center;
}

.all-time {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 24px 0 24px 0;
}

.all-time h2,
.history-section h2 {
  font-size: 18px;
  color: var(--text-h);
  margin: 0 0 12px;
}

.all-time-stats {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-h);
}

.stat-label {
  font-size: 13px;
  color: var(--text);
}

.history-section {
  margin-bottom: 24px;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.merge-error {
  margin: 0 0 12px;
  color: var(--red);
  font-size: 14px;
}

.history-actions {
  display: flex;
  gap: 8px;
}
</style>
