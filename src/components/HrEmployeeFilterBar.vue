<script setup>
import { EMPLOYMENT_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

const SEARCH_INPUT_ID = 'hr-employee-search'
const DEPARTMENT_FILTER_ID = 'hr-employee-department-filter'
const POSITION_FILTER_ID = 'hr-employee-position-filter'
const STATUS_FILTER_ID = 'hr-employee-status-filter'
const TYPE_FILTER_ID = 'hr-employee-type-filter'
const SEARCH_PLACEHOLDER = 'Type name or employee no.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'

defineProps({
  searchText: { type: String, required: true },
  filters: { type: Object, required: true },
  departmentOptions: { type: Array, default: () => [] },
  positionOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:search',
  'update:departmentId',
  'update:positionId',
  'update:status',
  'update:employmentType',
])
</script>

<template>
  <div class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-5">
    <div class="lg:col-span-1">
      <label :for="SEARCH_INPUT_ID" :class="LABEL_CLASS">Search</label>
      <input
        :id="SEARCH_INPUT_ID"
        type="search"
        :value="searchText"
        :placeholder="SEARCH_PLACEHOLDER"
        :maxlength="TEXT_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:search', $event.target.value)"
      />
    </div>
    <div>
      <label :for="DEPARTMENT_FILTER_ID" :class="LABEL_CLASS">Department</label>
      <select
        :id="DEPARTMENT_FILTER_ID"
        :value="filters.department_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:departmentId', $event.target.value)"
      >
        <option value="">All departments</option>
        <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="POSITION_FILTER_ID" :class="LABEL_CLASS">Position</label>
      <select
        :id="POSITION_FILTER_ID"
        :value="filters.position_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:positionId', $event.target.value)"
      >
        <option value="">All positions</option>
        <option v-for="option in positionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="TYPE_FILTER_ID" :class="LABEL_CLASS">Type</label>
      <select
        :id="TYPE_FILTER_ID"
        :value="filters.employment_type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:employmentType', $event.target.value)"
      >
        <option value="">All types</option>
        <option v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="STATUS_FILTER_ID" :class="LABEL_CLASS">Status</label>
      <select
        :id="STATUS_FILTER_ID"
        :value="filters.status"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:status', $event.target.value)"
      >
        <option value="">Active and on leave</option>
        <option v-for="option in EMPLOYMENT_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
