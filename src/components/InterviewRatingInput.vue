<script setup>
import { Star } from '@lucide/vue'
import { RATING_VALUES } from '@/utils/interviewDisplay.js'

const DEFAULT_EMPTY_LABEL = 'No rating'
const DEFAULT_GROUP_LABEL = 'Rating'
const LABEL_SEPARATOR = ' · '
const OPTION_BASE_CLASS =
  'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-sm font-semibold has-[:focus-visible]:ring-2 ring-focus ring-offset-1'
const SELECTED_CLASS = 'border-accent bg-accent-soft text-accent'
const IDLE_CLASS = 'border-line bg-surface text-ink hover:bg-accent-soft'

const props = defineProps({
  modelValue: { type: String, required: true },
  idPrefix: { type: String, required: true },
  scaleLabels: { type: Array, default: () => [] },
  emptyLabel: { type: String, default: DEFAULT_EMPTY_LABEL },
  hasEmptyOption: { type: Boolean, default: true },
  groupLabel: { type: String, default: DEFAULT_GROUP_LABEL },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function getOptionText(ratingValue) {
  const scaleLabel = props.scaleLabels[Number(ratingValue) - 1]
  return scaleLabel ? `${ratingValue}${LABEL_SEPARATOR}${scaleLabel}` : ratingValue
}

function getOptionClass(optionValue) {
  return [OPTION_BASE_CLASS, props.modelValue === optionValue ? SELECTED_CLASS : IDLE_CLASS]
}
</script>

<template>
  <div role="radiogroup" :aria-label="groupLabel" class="flex flex-wrap gap-2">
    <label v-if="hasEmptyOption" :class="getOptionClass('')">
      <input
        type="radio"
        class="sr-only"
        :name="`${idPrefix}-rating`"
        value=""
        :checked="modelValue === ''"
        :disabled="isDisabled"
        @change="emit('update:modelValue', '')"
      />
      {{ emptyLabel }}
    </label>
    <label v-for="ratingValue in RATING_VALUES" :key="ratingValue" :class="getOptionClass(ratingValue)">
      <input
        type="radio"
        class="sr-only"
        :name="`${idPrefix}-rating`"
        :value="ratingValue"
        :checked="modelValue === ratingValue"
        :disabled="isDisabled"
        @change="emit('update:modelValue', ratingValue)"
      />
      <Star :size="14" aria-hidden="true" />
      {{ getOptionText(ratingValue) }}
    </label>
  </div>
</template>
