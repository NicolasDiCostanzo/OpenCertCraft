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
</template>

<style scoped>
.defaults-controls {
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
