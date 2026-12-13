<script setup>
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const DEPARTMENT_LABEL = 'Department'
const ALL_DEPARTMENTS_LABEL = 'All departments'
const PREVIOUS_LABEL = 'Previous month'
const NEXT_LABEL = 'Next month'
const PREVIOUS_STEP = -1
const NEXT_STEP = 1
const FIELD_ID = 'leave-calendar-department'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const ICON_BUTTON_CLASS =
  'inline-flex items-center rounded-md border border-line bg-surface p-2 text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  monthLabel: { type: String, required: true },
  departmentId: { type: String, required: true },
  departmentOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['shift', 'update:departmentId'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end sm:justify-between">
    <div class="flex items-center gap-2">
      <button type="button" :class="ICON_BUTTON_CLASS" :aria-label="PREVIOUS_LABEL" :disabled="isDisabled" @click="emit('shift', PREVIOUS_STEP)">
        <ChevronLeft :size="16" aria-hidden="true" />
      </button>
      <span class="min-w-36 text-center text-sm font-bold text-ink" role="status">{{ monthLabel }}</span>
      <button type="button" :class="ICON_BUTTON_CLASS" :aria-label="NEXT_LABEL" :disabled="isDisabled" @click="emit('shift', NEXT_STEP)">
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>
    <div class="sm:w-56">
      <label :for="FIELD_ID" class="mb-1 block text-sm font-semibold text-ink">{{ DEPARTMENT_LABEL }}</label>
      <select
        :id="FIELD_ID"
        :value="departmentId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:departmentId', $event.target.value)"
      >
        <option value="">{{ ALL_DEPARTMENTS_LABEL }}</option>
        <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
