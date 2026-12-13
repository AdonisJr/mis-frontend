<script setup>
const YEAR_LABEL = 'Year'
const TYPE_LABEL = 'Leave type'
const ALL_TYPES_LABEL = 'All leave types'
const DEPARTMENT_LABEL = 'Department'
const ALL_DEPARTMENTS_LABEL = 'All departments'
const SEARCH_LABEL = 'Search'
const SEARCH_PLACEHOLDER = 'Employee no. or name'
const SEARCH_MAX_LENGTH = 100
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  year: { type: String, required: true },
  leaveTypeId: { type: String, required: true },
  departmentId: { type: String, required: true },
  search: { type: String, required: true },
  yearOptions: { type: Array, required: true },
  leaveTypeOptions: { type: Array, default: () => [] },
  departmentOptions: { type: Array, default: () => [] },
  idPrefix: { type: String, default: 'leave-balance' },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:filter'])

function emitFilter(filterKey, filterValue) {
  emit('update:filter', { key: filterKey, value: filterValue })
}
</script>

<template>
  <div class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
    <div>
      <label :for="`${idPrefix}-year`" class="mb-1 block text-sm font-semibold text-ink">{{ YEAR_LABEL }}</label>
      <select
        :id="`${idPrefix}-year`"
        :value="year"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('year', $event.target.value)"
      >
        <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-type`" class="mb-1 block text-sm font-semibold text-ink">{{ TYPE_LABEL }}</label>
      <select
        :id="`${idPrefix}-type`"
        :value="leaveTypeId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('leaveTypeId', $event.target.value)"
      >
        <option value="">{{ ALL_TYPES_LABEL }}</option>
        <option v-for="option in leaveTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-department`" class="mb-1 block text-sm font-semibold text-ink">{{ DEPARTMENT_LABEL }}</label>
      <select
        :id="`${idPrefix}-department`"
        :value="departmentId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('departmentId', $event.target.value)"
      >
        <option value="">{{ ALL_DEPARTMENTS_LABEL }}</option>
        <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-search`" class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</label>
      <input
        :id="`${idPrefix}-search`"
        type="search"
        :value="search"
        :placeholder="SEARCH_PLACEHOLDER"
        :maxlength="SEARCH_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emitFilter('search', $event.target.value)"
      />
    </div>
  </div>
</template>
