<script setup>
const DEPARTMENT_LABEL = 'Department'
const ALL_DEPARTMENTS_LABEL = 'All departments'
const SEARCH_LABEL = 'Search'
const SEARCH_PLACEHOLDER = 'Employee no. or name'
const FIELD_ID_PREFIX = 'dtr-filter-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  departmentId: { type: String, required: true },
  search: { type: String, required: true },
  departmentOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:departmentId', 'update:search'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
    <div class="sm:w-56">
      <label :for="`${FIELD_ID_PREFIX}department`" class="mb-1 block text-sm font-semibold text-ink">{{ DEPARTMENT_LABEL }}</label>
      <select
        :id="`${FIELD_ID_PREFIX}department`"
        :value="departmentId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:departmentId', $event.target.value)"
      >
        <option value="">{{ ALL_DEPARTMENTS_LABEL }}</option>
        <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div class="sm:flex-1">
      <label :for="`${FIELD_ID_PREFIX}search`" class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</label>
      <input
        :id="`${FIELD_ID_PREFIX}search`"
        type="search"
        :value="search"
        :placeholder="SEARCH_PLACEHOLDER"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:search', $event.target.value)"
      />
    </div>
  </div>
</template>
