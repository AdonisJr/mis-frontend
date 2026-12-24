<script setup>
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

const SEARCH_LABEL = 'Search'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  search: { type: String, default: null },
  filterValue: { type: String, required: true },
  filterOptions: { type: Array, required: true },
  filterLabel: { type: String, required: true },
  allLabel: { type: String, default: '' },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:search', 'update:filterValue'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
    <div v-if="search !== null" class="sm:flex-1">
      <label :for="`${idPrefix}-search`" class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</label>
      <input
        :id="`${idPrefix}-search`"
        type="search"
        :value="search"
        :maxlength="TEXT_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:search', $event.target.value)"
      />
    </div>
    <div class="sm:w-48">
      <label :for="`${idPrefix}-filter`" class="mb-1 block text-sm font-semibold text-ink">{{ filterLabel }}</label>
      <select
        :id="`${idPrefix}-filter`"
        :value="filterValue"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:filterValue', $event.target.value)"
      >
        <option v-if="allLabel !== ''" value="">{{ allLabel }}</option>
        <option v-for="option in filterOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
