<script setup lang="ts">
import { computed } from 'vue'
import { texts } from '../../texts/en'
import { clampCount } from '../../utils/clampCount'
import Card from '../ui/BaseCard.vue'
import FilterOption from './FilterOption.vue'

type CountSelection = number | 'all'

const props = defineProps<{
  max: number
  modelValue: CountSelection
}>()

const emit = defineEmits<{ 'update:modelValue': [value: CountSelection] }>()

const isCustom = computed(() => props.modelValue !== 'all' && props.max >= 1)

function updateCount(event: Event) {
  emit('update:modelValue', clampCount(Number((event.target as HTMLInputElement).value), props.max))
}
</script>

<template>
  <Card tag="fieldset" padding="md" radius="xl" bg="none">
    <legend>{{ texts.countLabel }}</legend>
    <FilterOption :text="texts.countAll(max)">
      <input
        type="radio"
        name="count-mode"
        :checked="modelValue === 'all'"
        @change="emit('update:modelValue', 'all')"
      />
    </FilterOption>
    <FilterOption :text="texts.countCustomLabel">
      <input
        type="radio"
        name="count-mode"
        :checked="isCustom"
        :disabled="max < 1"
        @change="emit('update:modelValue', max < 1 ? 'all' : Math.min(max, 1))"
      />
    </FilterOption>
    <input
      v-if="isCustom"
      class="count-input"
      type="number"
      min="1"
      :max="max"
      :value="modelValue"
      @change="updateCount"
    />
  </Card>
</template>

<style scoped>
.count-input {
  width: 90px;
  padding: 4px 8px;
  font: inherit;
  color: var(--text-h);
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 6px;
}
</style>
