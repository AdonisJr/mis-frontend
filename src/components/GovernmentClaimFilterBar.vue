<script setup>
import { GOVERNMENT_CLAIM_STATUS_OPTIONS } from '@/utils/governmentClaimSearch.js'

const SCHOOL_YEAR_LABEL = 'School year'
const ALL_SCHOOL_YEARS_LABEL = 'All school years'
const PROGRAM_LABEL = 'Program'
const ALL_PROGRAMS_LABEL = 'All programs'
const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const SCHOOL_YEAR_ID = 'government-claim-school-year'
const PROGRAM_ID = 'government-claim-program'
const STATUS_ID = 'government-claim-status'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  schoolYearId: { type: String, required: true },
  programId: { type: String, required: true },
  status: { type: String, required: true },
  schoolYears: { type: Array, required: true },
  programs: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:schoolYearId', 'update:programId', 'update:status'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:flex-wrap sm:items-end">
    <div class="sm:w-44">
      <label :for="SCHOOL_YEAR_ID" :class="LABEL_CLASS">{{ SCHOOL_YEAR_LABEL }}</label>
      <select
        :id="SCHOOL_YEAR_ID"
        :value="schoolYearId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:schoolYearId', $event.target.value)"
      >
        <option value="">{{ ALL_SCHOOL_YEARS_LABEL }}</option>
        <option v-for="schoolYear in schoolYears" :key="schoolYear.id" :value="String(schoolYear.id)">
          {{ schoolYear.name }}
        </option>
      </select>
    </div>
    <div class="sm:w-52">
      <label :for="PROGRAM_ID" :class="LABEL_CLASS">{{ PROGRAM_LABEL }}</label>
      <select
        :id="PROGRAM_ID"
        :value="programId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:programId', $event.target.value)"
      >
        <option value="">{{ ALL_PROGRAMS_LABEL }}</option>
        <option v-for="program in programs" :key="program.id" :value="String(program.id)">{{ program.name }}</option>
      </select>
    </div>
    <div class="sm:w-44">
      <label :for="STATUS_ID" :class="LABEL_CLASS">{{ STATUS_LABEL }}</label>
      <select
        :id="STATUS_ID"
        :value="status"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:status', $event.target.value)"
      >
        <option value="">{{ ALL_STATUSES_LABEL }}</option>
        <option v-for="statusOption in GOVERNMENT_CLAIM_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
          {{ statusOption.label }}
        </option>
      </select>
    </div>
  </div>
</template>
