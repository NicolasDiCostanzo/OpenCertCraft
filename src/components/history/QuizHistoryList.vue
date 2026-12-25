<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUserPreferencesStore } from '../../stores/userPreferences'
import { texts } from '../../texts/en'
import type { HistoryPageSize, Question, QuizHistoryEntry } from '../../types'
import { pageWindow, paginate } from '../../utils/paginate'
import SecondaryButton from '../ui/SecondaryButton.vue'
import QuizHistoryItem from './QuizHistoryItem.vue'

const PAGE_SIZES: HistoryPageSize[] = [5, 10, 25, 50, 100, 'all']
const [SMALLEST_PAGE_SIZE] = PAGE_SIZES as [number]

const props = defineProps<{
  entries: QuizHistoryEntry[]
  questions?: Question[]
  flaggedIds: string[]
  selecting?: boolean
  selectedIds?: string[]
}>()

const emit = defineEmits<{
  requestDelete: [id: string]
  review: [id: string]
  replay: [questions: Question[]]
  toggleSelect: [id: string]
}>()

const preferences = useUserPreferencesStore()
const requestedPage = ref(1)

const view = computed(() => paginate(props.entries, requestedPage.value, preferences.historyPageSize))
const pageSlots = computed(() => pageWindow(view.value.page, view.value.pageCount))
const showControls = computed(() => props.entries.length > SMALLEST_PAGE_SIZE)

function changePageSize(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  preferences.setHistoryPageSize(value === 'all' ? 'all' : (Number(value) as HistoryPageSize))
  requestedPage.value = 1
}
</script>

<template>
  <div class="history-list">
    <div v-if="entries.length === 0" class="empty">
      <p>{{ texts.noQuizzesTaken }}</p>
    </div>
    <template v-else>
      <div class="entries">
        <QuizHistoryItem
          v-for="entry in view.items"
          :key="entry.id"
          :entry="entry"
          :questions="questions"
          :flagged-ids="flaggedIds"
          :selecting="selecting"
          :selected="selectedIds?.includes(entry.id)"
          @review="emit('review', entry.id)"
          @replay="emit('replay', $event)"
          @request-delete="emit('requestDelete', $event)"
          @toggle-select="emit('toggleSelect', entry.id)"
        />
      </div>
      <div v-if="showControls" class="history-pagination">
        <label class="history-pagination__size-label">
          {{ texts.historyPageSizeLabel }}
          <select
            class="history-pagination__size"
            :value="String(preferences.historyPageSize)"
            @change="changePageSize"
          >
            <option v-for="size in PAGE_SIZES" :key="size" :value="String(size)">
              {{ size === 'all' ? texts.historyPageSizeAll : size }}
            </option>
          </select>
        </label>
        <nav v-if="view.pageCount > 1" class="history-pagination__nav">
          <SecondaryButton
            size="sm"
            class="history-pagination__prev"
            :disabled="view.page === 1"
            @click="requestedPage = view.page - 1"
          >
            {{ texts.previousPage }}
          </SecondaryButton>
          <template v-for="(slot, index) in pageSlots" :key="index">
            <SecondaryButton
              v-if="slot !== null"
              size="sm"
              class="history-pagination__page"
              :aria-current="slot === view.page ? 'page' : undefined"
              :aria-label="texts.pageLabel(slot)"
              @click="requestedPage = slot"
            >
              {{ slot }}
            </SecondaryButton>
            <span v-else class="history-pagination__gap" aria-hidden="true">{{ texts.pageGap }}</span>
          </template>
          <SecondaryButton
            size="sm"
            class="history-pagination__next"
            :disabled="view.page === view.pageCount"
            @click="requestedPage = view.page + 1"
          >
            {{ texts.nextPage }}
          </SecondaryButton>
        </nav>
      </div>
    </template>
  </div>
</template>

<style scoped>
.history-list {
  margin-top: 16px;
}

.empty {
  color: var(--text);
  font-size: 14px;
  text-align: center;
  padding: 24px;
}

.entries {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
}

.history-pagination__size-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text);
  font-size: 13px;
}

.history-pagination__size {
  font: inherit;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: transparent;
  color: var(--text);
}

.history-pagination__nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.history-pagination__gap {
  color: var(--text);
  font-size: 13px;
}

.history-pagination__page[aria-current='page'] {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-bg);
}
</style>
