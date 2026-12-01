<script setup lang="ts">
import { computed } from 'vue';
import { texts } from '../../texts/en';
import type { Question, QuestionAnswer } from '../../types';
import { buildExplainUrl } from '../../utils/explainPrompt';
import IconFlag from '../icons/IconFlag.vue';
import IconSparkles from '../icons/IconSparkles.vue';
import QuestionOptionsList from '../quiz/QuestionOptionsList.vue';
import Badge from '../ui/BaseBadge.vue';
import Card from '../ui/BaseCard.vue';
import RichText from '../ui/RichText.vue';
import SecondaryButton from '../ui/SecondaryButton.vue';

const props = defineProps<{
  question: Question | null
  answer: QuestionAnswer | null
  themeGroups: string[]
  flagged: boolean
  certName: string | undefined
}>()

const explainUrl = computed(() =>
  props.question ? buildExplainUrl(props.question, props.answer, props.certName) : '',
)

const emit = defineEmits<{
  'toggle-flag': [questionId: string]
}>()
</script>

<template>
  <Card tag="section" padding="xl" radius="2xl" class="detail-panel">
    <div v-if="question" class="detail-panel__content">
      <div class="detail-panel__tags">
        <Badge variant="tag">{{ texts.topic }}: {{ question.topic }}</Badge>
        <template v-for="group in themeGroups" :key="group">
          <Badge v-if="question.themes?.[group]?.length" variant="tag">
            {{ texts.themeGroupDisplay(group, question.themes[group]) }}
          </Badge>
        </template>
      </div>
      <div class="detail-panel__question">
        <RichText :text="question.question" />
      </div>
      <QuestionOptionsList
        class="detail-options"
        :question="question"
        :selected="answer?.selected ?? []"
        variant="review"
      />
      <div class="detail-panel__status">
        <Badge
          class="status-badge"
          size="md"
          :variant="answer?.correct ? 'status-correct' : 'status-incorrect'"
        >
          {{ answer?.correct ? texts.correct : texts.incorrect }}
        </Badge>
        <p v-if="answer">{{ texts.yourAnswer }}: {{ answer.selected.join(', ') }}</p>
        <p v-else>{{ texts.noAnswer }}</p>
        <p v-if="answer && !answer.correct">
          {{ texts.correctAnswer }}: {{ Array.isArray(question.answers) ? question.answers.join(', ') : question.answers }}
        </p>
      </div>
      <div v-if="question.explanation" class="detail-panel__explanation">
        <strong>{{ texts.explanation }}:</strong>
        <RichText :text="question.explanation" />
      </div>
      <div class="detail-panel__actions">
        <a
          :href="explainUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="detail-panel__explain-link"
        >
          <IconSparkles width="16" height="16" />
          {{ texts.explainWithAi }}
        </a>
        <SecondaryButton size="md" :icon="IconFlag" @click="emit('toggle-flag', question.id)">
          {{ flagged ? texts.unflag : texts.flag }}
        </SecondaryButton>
      </div>
    </div>
  </Card>
</template>

<style scoped>
.detail-panel {
  margin-bottom: 24px;
}

.detail-panel__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.detail-panel__question {
  font-size: 17px;
  line-height: 1.5;
  color: var(--text-h);
  margin: 0 0 16px;
}

.detail-options {
  margin-bottom: 16px;
}

.detail-panel__status {
  margin-bottom: 16px;
}

.detail-panel__status p {
  margin: 4px 0;
  color: var(--text);
}

.status-badge {
  margin-bottom: 8px;
}

.detail-panel__explanation {
  padding: 12px 14px;
  background: var(--accent-bg);
  border-radius: 8px;
  color: var(--text);
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 16px;
}

.detail-panel__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.detail-panel__explain-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  font-size: 14px;
  color: var(--text);
  text-decoration: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  transition: border-color 0.15s ease, color 0.15s ease;
}

.detail-panel__explain-link:hover,
.detail-panel__explain-link:focus-visible {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
