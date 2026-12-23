<script setup>
import { computed, ref } from 'vue'
import { filterEmployeeOptions } from '@/utils/payrollRunForm.js'

const SEARCH_ID = 'payroll-employee-picker-search'
const ERROR_ID = 'payroll-employee-picker-error'
const LABEL_TEXT = 'Employees'
const SEARCH_LABEL = 'Search employees'
const LOADING_TEXT = 'Loading employees…'
const EMPTY_TEXT = 'No employees match.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  options: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  errorText: { type: String, default: '' },
  isLoading: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])

const searchText = ref('')
const visibleOptions = computed(() => filterEmployeeOptions(props.options, searchText.value))
const selectedCountText = computed(() => `${props.selectedIds.length} selected`)

function isSelected(optionValue) {
  return props.selectedIds.includes(optionValue)
}
</script>

<template>
  <fieldset :aria-describedby="errorText ? ERROR_ID : undefined">
    <legend class="mb-1 flex w-full items-center justify-between text-sm font-semibold text-ink">
      <span>{{ LABEL_TEXT }}</span>
      <span class="text-xs font-normal text-ink-muted tabular-nums" aria-live="polite">{{ selectedCountText }}</span>
    </legend>
    <label :for="SEARCH_ID" class="sr-only">{{ SEARCH_LABEL }}</label>
    <input :id="SEARCH_ID" v-model="searchText" type="search" autocomplete="off" :class="INPUT_CLASS" :placeholder="SEARCH_LABEL" :disabled="isDisabled" />
    <p v-if="isLoading" class="mt-2 text-sm text-ink-muted">{{ LOADING_TEXT }}</p>
    <ul v-else class="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
      <li v-for="option in visibleOptions" :key="option.value">
        <label class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-accent-soft">
          <input
            type="checkbox"
            class="size-4 rounded-sm border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
            :checked="isSelected(option.value)"
            :disabled="isDisabled"
            @change="emit('toggle', option.value)"
          />
          <span>{{ option.label }}</span>
        </label>
      </li>
      <li v-if="visibleOptions.length === 0" class="px-3 py-3 text-sm text-ink-muted">{{ EMPTY_TEXT }}</li>
    </ul>
    <p v-if="errorText" :id="ERROR_ID" class="mt-1 text-xs text-danger">{{ errorText }}</p>
  </fieldset>
</template>
