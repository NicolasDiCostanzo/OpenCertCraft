<script setup lang="ts">
import { links } from '../../config'
import { texts } from '../../texts/en'
import { formatLongDate } from '../../utils/examDisplay'

defineProps<{ retiredAfter: string; contact?: boolean }>()
</script>

<template>
  <p class="retirement-notice">
    {{ texts.retiredNotice(formatLongDate(retiredAfter)) }}
    <template v-if="contact">
      {{ texts.retiredContactBefore }}
      <a :href="links.newIssue" target="_blank" rel="noopener noreferrer">{{ texts.retiredContactLink }}</a>
    </template>
  </p>
</template>

<style scoped>
.retirement-notice {
  margin: 0;
  color: var(--text-h);
  font-size: 15px;
  font-weight: 500;
}

.retirement-notice a {
  color: var(--accent);
}
</style>
