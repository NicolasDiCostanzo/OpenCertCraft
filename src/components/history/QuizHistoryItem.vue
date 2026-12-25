<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { texts } from '../../texts/en'
import type { Question, QuizHistoryEntry } from '../../types'
import { buildReplaySets, unionReplaySets } from '../../utils/replaySets'
import IconEye from '../icons/IconEye.vue'
import IconReplay from '../icons/IconReplay.vue'
import IconTrash from '../icons/IconTrash.vue'
import Card from '../ui/BaseCard.vue'
import SecondaryButton from '../ui/SecondaryButton.vue'

const props = defineProps<{
  entry: QuizHistoryEntry
  questions?: Question[]
  flaggedIds: string[]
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

const replaySets = computed(() => (props.questions ? buildReplaySets(props.entry, props.questions, props.flaggedIds) : null))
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
      <SecondaryButton size="sm" :aria-label="texts.review" :title="texts.review" @click="emit('review')">
        <IconEye class="entry-btn__icon" />
        <span class="entry-btn__label">{{ texts.review }}</span>
      </SecondaryButton>
      <SecondaryButton
        size="sm"
        danger
        :aria-label="texts.delete"
        :title="texts.delete"
        @click="emit('requestDelete', entry.id)"
      >
        <IconTrash class="entry-btn__icon" />
        <span class="entry-btn__label">{{ texts.delete }}</span>
      </SecondaryButton>
    </div>
    <div v-if="replaySets && showReplay" class="entry-replay">
      <div class="entry-replay__group">
        <div class="entry-replay__toggles">
          <label class="entry-replay__toggle">
            <input
              v-model="wrongTicked"
              type="checkbox"
              class="entry-replay__wrong"
              :disabled="replaySets.wrong.length === 0"
              :aria-labelledby="`${wrongLabelId} ${infoId}`"
            />
            <span class="entry-replay__label">
              <span :id="wrongLabelId">{{ texts.replayToggleWrong(replaySets.wrong.length) }}</span>
              <span class="entry-replay__sizer" aria-hidden="true">{{ texts.replayToggleWrong(Math.max(replaySets.wrong.length, 88)) }}</span>
            </span>
          </label>
          <label class="entry-replay__toggle">
            <input
              v-model="flaggedTicked"
              type="checkbox"
              class="entry-replay__flagged"
              :disabled="replaySets.flagged.length === 0"
              :aria-labelledby="`${flaggedLabelId} ${infoId}`"
            />
            <span class="entry-replay__label">
              <span :id="flaggedLabelId">{{ texts.replayToggleFlagged(replaySets.flagged.length) }}</span>
              <span class="entry-replay__sizer" aria-hidden="true">{{ texts.replayToggleFlagged(Math.max(replaySets.flagged.length, 88)) }}</span>
            </span>
          </label>
        </div>
        <SecondaryButton
          size="sm"
          class="entry-replay__start"
          :aria-label="texts.replayStart"
          :title="texts.replayStart"
          :disabled="!wrongTicked && !flaggedTicked"
          @click="replay"
        >
          <IconReplay class="entry-btn__icon" />
          <span class="entry-btn__label">{{ texts.replayStart }}</span>
        </SecondaryButton>
      </div>
    </div>
  </Card>
</template>

<style scoped>
.entry {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 16px;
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
  gap: 4px 16px;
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
  flex-basis: 100%;
}

.entry-replay__group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 4px 4px 4px 12px;
  border: 1px solid var(--accent-border);
  border-radius: var(--radius-lg);
  background: var(--accent-bg);
}

.entry-replay__toggles {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.entry-replay__toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-h);
}

.entry-replay__label {
  display: inline-grid;
  font-variant-numeric: tabular-nums;
}

.entry-replay__label > * {
  grid-area: 1 / 1;
}

.entry-replay__sizer {
  visibility: hidden;
}

.entry-replay__toggle:has(:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}

.entry-replay__toggle input {
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
  margin: 0;
}

.entry-btn__icon {
  display: none;
  width: 16px;
  height: 16px;
}

.entry .entry-replay__start {
  border-color: var(--accent-border);
  color: var(--accent);
}

.entry .entry-actions .btn--danger {
  padding: 6px 10px;
  border-color: color-mix(in srgb, var(--red) 45%, var(--border));
  color: var(--red);
}

.entry-actions .btn--danger .entry-btn__icon {
  display: block;
}

.entry-actions .btn--danger .entry-btn__label {
  display: none;
}

@media (max-width: 600px) {
  .entry {
    column-gap: 4px;
  }

  .entry-info {
    flex: 1 1 0;
    min-width: 0;
  }

  .entry-replay {
    display: contents;
  }

  .entry-replay::before {
    content: '';
    flex-basis: 100%;
    height: 0;
    margin-top: -12px;
    order: 1;
  }

  .entry-replay__group {
    order: 1;
    flex: 0 1 auto;
    min-width: 0;
    padding-left: 6px;
    gap: 6px 30px;
  }

  .entry-replay__toggles {
    gap: 6px;
  }

  .entry-replay__toggle {
    gap: 3px;
    font-size: 12px;
  }

  .entry-replay__toggle input {
    width: 14px;
    height: 14px;
  }

  .entry-actions {
    order: 2;
    gap: 4px;
  }

  .entry-btn__icon {
    display: block;
  }

  .entry-btn__label {
    display: none;
  }

  .entry .entry-replay__start,
  .entry .entry-actions .btn {
    display: inline-flex;
    padding: 6px;
  }
}
</style>
