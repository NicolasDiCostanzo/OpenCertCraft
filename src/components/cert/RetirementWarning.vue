<script setup lang="ts">
import { computed, inject } from 'vue'
import { useCertListing } from '../../composables/useCertListing'
import { links } from '../../config'
import { headerNoticesKey } from '../../headerNotices'
import { useUserPreferencesStore } from '../../stores/userPreferences'
import { texts } from '../../texts/en'
import type { CertBundleMeta } from '../../types'
import { formatLongDate } from '../../utils/examDisplay'
import IconWarning from '../icons/IconWarning.vue'

const { certs } = defineProps<{ certs: CertBundleMeta[] }>()

const { codeLabel } = useCertListing()
const preferences = useUserPreferencesStore()
const headerNotices = inject(headerNoticesKey, null)

const warnings = computed(() =>
  certs.flatMap(({ exam: { code }, retiredAfter, replacedBy }) =>
    retiredAfter && !preferences.isRetirementDismissed(code, retiredAfter)
      ? [{ code, retiredAfter, replacedBy }]
      : [],
  ),
)
</script>

<template>
  <Teleport :to="headerNotices ?? 'body'" :disabled="!headerNotices" defer>
    <TransitionGroup name="retirement-warning" appear>
      <aside v-for="warning in warnings" :key="warning.code" class="retirement-warning" data-testid="retirement-warning">
        <div class="retirement-warning__clip">
          <div class="retirement-warning__bar">
            <IconWarning class="retirement-warning__icon" />
            <p class="retirement-warning__message">
              <strong>{{ texts.retiredWarning(codeLabel(warning.code), formatLongDate(warning.retiredAfter)) }}</strong>
              <template v-if="warning.replacedBy">{{ ' ' }}{{ texts.retiredReplacement(codeLabel(warning.replacedBy)) }}</template>
              {{ texts.retiredContactBefore }}
              <a :href="links.newIssue" target="_blank" rel="noopener noreferrer">{{ texts.retiredContactLink }}</a>
            </p>
            <button
              type="button"
              class="retirement-warning__dismiss"
              :aria-label="texts.dismiss"
              @click="preferences.dismissRetirement(warning.code, warning.retiredAfter)"
            >&times;</button>
          </div>
        </div>
      </aside>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.retirement-warning {
  display: grid;
  grid-template-rows: 1fr;
}

.retirement-warning__clip {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 0;
  overflow: hidden;
}

.retirement-warning__bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 2px solid var(--warning);
  background: var(--warning-bg);
  color: var(--text-h);
  text-align: left;
}

.retirement-warning__icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  color: var(--warning);
}

.retirement-warning__message {
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
}

.retirement-warning__message a {
  color: inherit;
  text-decoration: underline;
}

.retirement-warning__dismiss {
  padding: 0 4px;
  border: none;
  background: none;
  cursor: pointer;
  color: inherit;
  font: inherit;
  font-size: 22px;
  line-height: 1;
}

.retirement-warning-enter-active,
.retirement-warning-leave-active {
  transition: grid-template-rows 0.35s ease;
}

.retirement-warning-enter-from,
.retirement-warning-leave-to {
  grid-template-rows: 0fr;
}

@media (prefers-reduced-motion: reduce) {
  .retirement-warning-enter-active,
  .retirement-warning-leave-active {
    transition: none;
  }
}
</style>
