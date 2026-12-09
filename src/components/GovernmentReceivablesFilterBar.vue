<script setup>
const AS_OF_LABEL = 'As of'
const SCHOOL_YEAR_LABEL = 'School year'
const ALL_SCHOOL_YEARS_LABEL = 'All school years'
const PROGRAM_LABEL = 'Program'
const ALL_PROGRAMS_LABEL = 'All programs'
const AS_OF_ID = 'government-receivables-as-of'
const SCHOOL_YEAR_ID = 'government-receivables-school-year'
const PROGRAM_ID = 'government-receivables-program'
const AS_OF_ERROR_ID = 'government-receivables-as-of-error'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  asOf: { type: String, required: true },
  schoolYearId: { type: String, required: true },
  programId: { type: String, required: true },
  schoolYears: { type: Array, required: true },
  programs: { type: Array, required: true },
  asOfError: { type: String, default: '' },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:asOf', 'update:schoolYearId', 'update:programId'])
</script>

<template>
  <div class="border-b border-line px-4 py-3 print:hidden">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div class="sm:w-40">
        <label :for="AS_OF_ID" :class="LABEL_CLASS">{{ AS_OF_LABEL }}</label>
        <input
          :id="AS_OF_ID"
          type="date"
          :value="asOf"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="asOfError !== ''"
          :aria-describedby="asOfError !== '' ? AS_OF_ERROR_ID : undefined"
          @input="emit('update:asOf', $event.target.value)"
        />
      </div>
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
    </div>
    <p v-if="asOfError" :id="AS_OF_ERROR_ID" role="alert" class="mt-2 text-xs text-danger">{{ asOfError }}</p>
  </div>
</template>
