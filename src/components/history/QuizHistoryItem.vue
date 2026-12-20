<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { texts } from '../../texts/en'
import type { Question, QuizHistoryEntry } from '../../types'
import { buildReplaySets, unionReplaySets } from '../../utils/replaySets'
import Card from '../ui/BaseCard.vue'
import SecondaryButton from '../ui/SecondaryButton.vue'

const props = defineProps<{
  entry: QuizHistoryEntry
  questions?: Question[]
  selecting?: boolean
  selected?: boolean
}>()

const emit = defineEmits<{
  review: []
  replay: [questions: Question[]]
  requestDelete: [id: string]
  toggleSelect: []
}>()

const infoId = useId()
const wrongLabelId = useId()
const flaggedLabelId = useId()
const wrongTicked = ref(false)
const flaggedTicked = ref(false)

const replaySets = computed(() => (props.questions ? buildReplaySets(props.entry, props.questions) : null))
const showReplay = computed(() => !!replaySets.value && (replaySets.value.wrong.length > 0 || replaySets.value.flagged.length > 0))

function replay() {
  if (!replaySets.value) return
  emit(
    'replay',
    unionReplaySets({
      wrong: wrongTicked.value ? replaySets.value.wrong : [],
      flagged: flaggedTicked.value ? replaySets.value.flagged : [],
    }),
  )
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDuration(ms: number): string {
  if (ms < 60_000) return `${Math.round(ms / 1000)} s`
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)} min`
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.floor((ms % 3_600_000) / 60_000)
  return `${hours} h ${String(minutes).padStart(2, '0')} min`
}

const completedIn = computed(() => {
  const { startedAt, finishedAt, durationMs } = props.entry
  const ms = durationMs ?? finishedAt - startedAt
  return Number.isFinite(ms) && ms >= 0 ? formatDuration(ms) : null
})
</script>

<template>
  <Card padding="sm" radius="lg" class="entry">
    <input
      v-if="selecting && entry.mode === 'preparation'"
      type="checkbox"
      class="entry-select"
      :checked="selected"
      :aria-labelledby="infoId"
      @change="emit('toggleSelect')"
    />
    <div :id="infoId" class="entry-info">
      <span class="entry-mode">{{ entry.mode === 'exam' ? texts.modeExam : texts.modePreparation }}</span>
      <span class="entry-date">{{ formatDate(entry.finishedAt) }}</span>
      <span class="entry-count">{{ texts.questionsCount(entry.result.totalAnswered) }}</span>
      <span v-if="completedIn" class="entry-duration">{{ texts.completedIn(completedIn) }}</span>
      <span class="entry-score" :class="entry.result.passed ? 'score--passed' : 'score--failed'">
        {{ Math.round(entry.result.percentCorrect) }}%
      </span>
    </div>
    <div class="entry-actions">
      <SecondaryButton size="sm" @click="emit('review')">{{ texts.review }}</SecondaryButton>
      <SecondaryButton size="sm" danger @click="emit('requestDelete', entry.id)">{{ texts.delete }}</SecondaryButton>
    </div>
    <div v-if="replaySets && showReplay" class="entry-replay">
      <label class="entry-replay__toggle">
        <input
          v-model="wrongTicked"
          type="checkbox"
          class="entry-replay__wrong"
          :disabled="replaySets.wrong.length === 0"
          :aria-labelledby="`${wrongLabelId} ${infoId}`"
        />
        <span :id="wrongLabelId">{{ texts.replayToggleWrong(replaySets.wrong.length) }}</span>
      </label>
      <label class="entry-replay__toggle">
        <input
          v-model="flaggedTicked"
          type="checkbox"
          class="entry-replay__flagged"
          :disabled="replaySets.flagged.length === 0"
          :aria-labelledby="`${flaggedLabelId} ${infoId}`"
        />
        <span :id="flaggedLabelId">{{ texts.replayToggleFlagged(replaySets.flagged.length) }}</span>
      </label>
      <SecondaryButton size="sm" class="entry-replay__start" :disabled="!wrongTicked && !flaggedTicked" @click="replay">
        {{ texts.replayStart }}
      </SecondaryButton>
    </div>
  </Card>
</template>

<style scoped>
.entry {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.entry-select {
  accent-color: var(--accent);
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.entry-info {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.entry-mode {
  font-weight: 500;
  color: var(--text-h);
  font-size: 14px;
}

.entry-date,
.entry-count,
.entry-duration {
  color: var(--text);
  font-size: 13px;
}

.entry-score {
  font-weight: 600;
  font-size: 14px;
}

.score--passed {
  color: var(--green);
}

.score--failed {
  color: var(--red);
}

.entry-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}
.entry-replay {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  flex-basis: 100%;
}

.entry-replay__toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-h);
}

.entry-replay__toggle:has(:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}

.entry-replay__toggle input {
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
}
</style>
