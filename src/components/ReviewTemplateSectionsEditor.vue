<script setup>
import { Plus, Trash2 } from '@lucide/vue'
import {
  CRITERIA_MAX,
  CRITERION_MAX_LENGTH,
  SECTIONS_MAX,
  SECTION_TITLE_MAX_LENGTH,
  addSectionCriterion,
  removeSectionCriterion,
} from '@/utils/reviewTemplateForm.js'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-ink-muted'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  sections: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:section', 'add-section', 'remove-section'])

function getError(errorKey) {
  return props.fieldErrors[errorKey]?.[0] ?? ''
}

function updateSection(sectionIndex, sectionPatch) {
  emit('update:section', { sectionIndex, section: { ...props.sections[sectionIndex], ...sectionPatch } })
}

function updateCriterion(sectionIndex, criterionIndex, criterionPatch) {
  const section = props.sections[sectionIndex]
  const criteria = section.criteria.map((criterion, index) => (index === criterionIndex ? { ...criterion, ...criterionPatch } : criterion))
  emit('update:section', { sectionIndex, section: { ...section, criteria } })
}

function addCriterion(sectionIndex) {
  emit('update:section', { sectionIndex, section: addSectionCriterion(props.sections[sectionIndex]) })
}

function removeCriterion(sectionIndex, criterionIndex) {
  emit('update:section', { sectionIndex, section: removeSectionCriterion(props.sections[sectionIndex], criterionIndex) })
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm font-semibold text-ink">Sections and criteria</span>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || sections.length >= SECTIONS_MAX" @click="emit('add-section')">
        <Plus :size="16" aria-hidden="true" />
        Add section
      </button>
    </div>
    <p v-if="getError('sections')" :class="ERROR_CLASS">{{ getError('sections') }}</p>
    <ol class="space-y-4">
      <li v-for="(section, sectionIndex) in sections" :key="sectionIndex" class="space-y-3 rounded-md border border-line p-3">
        <div class="flex items-start gap-2">
          <div class="flex-1">
            <label :for="`template-section-${sectionIndex}-title`" :class="LABEL_CLASS">Section {{ sectionIndex + 1 }} title</label>
            <input
              :id="`template-section-${sectionIndex}-title`"
              type="text"
              :maxlength="SECTION_TITLE_MAX_LENGTH"
              :value="section.title"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-invalid="Boolean(getError(`sections.${sectionIndex}.title`))"
              @input="updateSection(sectionIndex, { title: $event.target.value })"
            />
            <p v-if="getError(`sections.${sectionIndex}.title`)" :class="ERROR_CLASS">{{ getError(`sections.${sectionIndex}.title`) }}</p>
          </div>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="mt-5"
            :disabled="isDisabled || sections.length <= 1"
            :aria-label="`Remove section ${sectionIndex + 1}`"
            @click="emit('remove-section', sectionIndex)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>
        <p v-if="getError(`sections.${sectionIndex}.criteria`)" :class="ERROR_CLASS">{{ getError(`sections.${sectionIndex}.criteria`) }}</p>
        <ol class="space-y-2">
          <template v-for="(criterion, criterionIndex) in section.criteria" :key="criterionIndex">
            <li class="grid gap-2 sm:grid-cols-[1fr_8rem_auto] sm:items-start">
              <div>
                <label :for="`template-criterion-${sectionIndex}-${criterionIndex}-description`" :class="LABEL_CLASS">Criterion {{ criterionIndex + 1 }}</label>
                <input
                  :id="`template-criterion-${sectionIndex}-${criterionIndex}-description`"
                  type="text"
                  :maxlength="CRITERION_MAX_LENGTH"
                  :value="criterion.description"
                  :class="INPUT_CLASS"
                  :disabled="isDisabled"
                  :aria-invalid="Boolean(getError(`sections.${sectionIndex}.criteria.${criterionIndex}.description`))"
                  @input="updateCriterion(sectionIndex, criterionIndex, { description: $event.target.value })"
                />
                <p v-if="getError(`sections.${sectionIndex}.criteria.${criterionIndex}.description`)" :class="ERROR_CLASS">
                  {{ getError(`sections.${sectionIndex}.criteria.${criterionIndex}.description`) }}
                </p>
              </div>
              <div>
                <label :for="`template-criterion-${sectionIndex}-${criterionIndex}-weight`" :class="LABEL_CLASS">Weight (%)</label>
                <input
                  :id="`template-criterion-${sectionIndex}-${criterionIndex}-weight`"
                  type="text"
                  inputmode="decimal"
                  :value="criterion.weight"
                  :class="INPUT_CLASS"
                  class="tabular-nums"
                  :disabled="isDisabled"
                  :aria-invalid="Boolean(getError(`sections.${sectionIndex}.criteria.${criterionIndex}.weight`))"
                  @input="updateCriterion(sectionIndex, criterionIndex, { weight: $event.target.value })"
                />
                <p v-if="getError(`sections.${sectionIndex}.criteria.${criterionIndex}.weight`)" :class="ERROR_CLASS">
                  {{ getError(`sections.${sectionIndex}.criteria.${criterionIndex}.weight`) }}
                </p>
              </div>
              <button
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="sm:mt-5"
                :disabled="isDisabled || section.criteria.length <= 1"
                :aria-label="`Remove criterion ${criterionIndex + 1} of section ${sectionIndex + 1}`"
                @click="removeCriterion(sectionIndex, criterionIndex)"
              >
                <Trash2 :size="16" aria-hidden="true" />
              </button>
            </li>
          </template>
        </ol>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || section.criteria.length >= CRITERIA_MAX" @click="addCriterion(sectionIndex)">
          <Plus :size="16" aria-hidden="true" />
          Add criterion
        </button>
      </li>
    </ol>
  </div>
</template>
