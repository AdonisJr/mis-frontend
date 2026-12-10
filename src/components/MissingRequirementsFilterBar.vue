<script setup>
import { buildRequirementTypeOptionLabel } from '@/utils/requirementTypeDisplay.js'

const SCHOOL_YEAR_LABEL = 'School year'
const NO_SCHOOL_YEARS_LABEL = 'No school years'
const TERM_LABEL = 'Term'
const GRADE_LEVEL_LABEL = 'Grade level'
const ALL_GRADE_LEVELS_LABEL = 'All grade levels'
const SECTION_LABEL = 'Section'
const ALL_SECTIONS_LABEL = 'All sections'
const REQUIREMENT_LABEL = 'Requirement'
const ALL_REQUIREMENTS_LABEL = 'All requirements'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  filters: { type: Object, required: true },
  schoolYears: { type: Array, required: true },
  terms: { type: Array, required: true },
  gradeLevels: { type: Array, required: true },
  sections: { type: Array, required: true },
  requirementTypes: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change-school-year', 'change-grade-level', 'change-filter'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:flex-wrap sm:items-end print:hidden">
    <div class="sm:w-44">
      <label for="missing-school-year" class="mb-1 block text-sm font-semibold text-ink">{{ SCHOOL_YEAR_LABEL }}</label>
      <select
        id="missing-school-year"
        :value="filters.schoolYearId"
        :class="INPUT_CLASS"
        :disabled="isDisabled || schoolYears.length === 0"
        @change="emit('change-school-year', $event.target.value)"
      >
        <option v-if="schoolYears.length === 0" value="">{{ NO_SCHOOL_YEARS_LABEL }}</option>
        <option v-for="schoolYear in schoolYears" :key="schoolYear.id" :value="String(schoolYear.id)">
          {{ schoolYear.name }}
        </option>
      </select>
    </div>
    <div v-if="terms.length > 0" class="sm:w-44">
      <label for="missing-term" class="mb-1 block text-sm font-semibold text-ink">{{ TERM_LABEL }}</label>
      <select
        id="missing-term"
        :value="filters.termId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('change-filter', { key: 'termId', value: $event.target.value })"
      >
        <option v-for="term in terms" :key="term.id" :value="String(term.id)">{{ term.label }}</option>
      </select>
    </div>
    <div class="sm:w-44">
      <label for="missing-grade-level" class="mb-1 block text-sm font-semibold text-ink">{{ GRADE_LEVEL_LABEL }}</label>
      <select
        id="missing-grade-level"
        :value="filters.gradeLevelId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('change-grade-level', $event.target.value)"
      >
        <option value="">{{ ALL_GRADE_LEVELS_LABEL }}</option>
        <option v-for="gradeLevel in gradeLevels" :key="gradeLevel.id" :value="String(gradeLevel.id)">
          {{ gradeLevel.name }}
        </option>
      </select>
    </div>
    <div class="sm:w-44">
      <label for="missing-section" class="mb-1 block text-sm font-semibold text-ink">{{ SECTION_LABEL }}</label>
      <select
        id="missing-section"
        :value="filters.sectionId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('change-filter', { key: 'sectionId', value: $event.target.value })"
      >
        <option value="">{{ ALL_SECTIONS_LABEL }}</option>
        <option v-for="section in sections" :key="section.id" :value="String(section.id)">{{ section.label }}</option>
      </select>
    </div>
    <div class="sm:w-56">
      <label for="missing-requirement" class="mb-1 block text-sm font-semibold text-ink">{{ REQUIREMENT_LABEL }}</label>
      <select
        id="missing-requirement"
        :value="filters.requirementTypeId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('change-filter', { key: 'requirementTypeId', value: $event.target.value })"
      >
        <option value="">{{ ALL_REQUIREMENTS_LABEL }}</option>
        <option v-for="requirementType in requirementTypes" :key="requirementType.id" :value="String(requirementType.id)">
          {{ buildRequirementTypeOptionLabel(requirementType) }}
        </option>
      </select>
    </div>
  </div>
</template>
