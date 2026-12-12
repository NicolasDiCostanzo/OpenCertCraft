<script setup lang="ts">
import { texts } from '../../texts/en'
import SecondaryButton from '../ui/SecondaryButton.vue'

defineProps<{
  hasSnapshot: boolean
  isSaved: boolean
}>()

defineEmits<{ save: []; reset: []; clear: [] }>()
</script>

<template>
  <div class="defaults-controls">
    <p class="defaults-hint">{{ texts.defaultsHint }}</p>
    <div class="defaults-actions">
      <SecondaryButton size="sm" class="defaults-save" :disabled="isSaved" @click="$emit('save')">
        {{ isSaved ? texts.defaultsSaved : texts.defaultsSave }}
      </SecondaryButton>
      <SecondaryButton v-if="hasSnapshot && !isSaved" size="sm" class="defaults-reset" @click="$emit('reset')">
        {{ texts.defaultsReset }}
      </SecondaryButton>
      <button v-if="hasSnapshot" type="button" class="defaults-clear" @click="$emit('clear')">
        {{ texts.defaultsClear }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.defaults-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.defaults-hint {
  margin: 0;
  max-width: 480px;
  font-size: 13px;
  text-align: center;
  color: var(--text);
}

.defaults-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.defaults-clear {
  font: inherit;
  font-size: 13px;
  padding: 0;
  border: none;
  background: none;
  color: var(--text);
  text-decoration: underline;
  cursor: pointer;
}

.defaults-clear:hover {
  color: var(--accent);
}
</style>
