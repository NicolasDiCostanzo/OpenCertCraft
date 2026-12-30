<script setup lang="ts">
import { texts } from '../../texts/en'
import { formatLongDate } from '../../utils/examDisplay'
import IconWarning from '../icons/IconWarning.vue'

defineProps<{ retiredAfter: string; replacedBy?: string }>()
</script>

<template>
  <div class="retirement-card-warning" data-testid="card-retirement-warning">
    <IconWarning class="retirement-card-warning__icon" />
    <p class="retirement-card-warning__message">
      <strong>{{ texts.retiredNotice(formatLongDate(retiredAfter)) }}</strong>
      <template v-if="replacedBy">{{ ' ' }}{{ texts.retiredReplacement(replacedBy) }}</template>
    </p>
  </div>
</template>

<style scoped>
.retirement-card-warning {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border: 2px solid var(--warning);
  border-radius: var(--radius-lg);
  background: var(--warning-bg);
  color: var(--text-h);
  text-align: left;
}

.retirement-card-warning__icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  color: var(--warning);
}

.retirement-card-warning__message {
  margin: 0;
  font-size: 14px;
}
</style>
