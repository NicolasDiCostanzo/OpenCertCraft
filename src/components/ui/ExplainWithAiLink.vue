<script setup lang="ts">
import { computed } from 'vue'
import { texts } from '../../texts/en'
import type { Question, QuestionAnswer } from '../../types'
import { buildExplainUrl } from '../../utils/explainPrompt'
import IconSparkles from '../icons/IconSparkles.vue'

const props = defineProps<{
  question: Question
  answer: QuestionAnswer | null
  certName: string | undefined
}>()

const href = computed(() => buildExplainUrl(props.question, props.answer, props.certName))
</script>

<template>
  <a :href="href" target="_blank" rel="noopener noreferrer" class="explain-link">
    <IconSparkles width="16" height="16" />
    {{ texts.explainWithAi }}
  </a>
</template>

<style scoped>
.explain-link {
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

.explain-link:hover,
.explain-link:focus-visible {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
