<script setup lang="ts">
import { computed, useId } from 'vue'
import { texts } from '../../texts/en'
import type { QuizHistoryEntry } from '../../types'
import Card from '../ui/BaseCard.vue'
import SecondaryButton from '../ui/SecondaryButton.vue'

const props = defineProps<{
  entry: QuizHistoryEntry
  selecting?: boolean
  selected?: boolean
}>()

const emit = defineEmits<{
  review: []
  requestDelete: [id: string]
  toggleSelect: []
}>()

const infoId = useId()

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
  const { startedAt, finishedAt } = props.entry
  if (!Number.isFinite(startedAt) || !Number.isFinite(finishedAt) || finishedAt < startedAt) {
    return null
  }
  return formatDuration(finishedAt - startedAt)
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
  </Card>
</template>

<style scoped>
.entry {
  display: flex;
  align-items: center;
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
</style>
