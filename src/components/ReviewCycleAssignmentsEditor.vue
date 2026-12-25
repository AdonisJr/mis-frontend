<script setup>
import { Plus, Trash2 } from '@lucide/vue'
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { ASSIGNMENTS_MAX } from '@/utils/reviewCycleForm.js'

const ANY_TYPE_LABEL = 'Any type'
const CHOOSE_LABEL = 'Choose…'
const INACTIVE_CHIP_CLASS = 'rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const HEADER_CLASS = 'px-2 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted'

const props = defineProps({
  assignments: { type: Array, required: true },
  bulkTemplateId: { type: String, default: '' },
  templateOptions: { type: Array, default: () => [] },
  positionOptions: { type: Array, default: () => [] },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:assignment', 'update:bulkTemplateId', 'add', 'remove', 'map-remaining'])

function getError(errorKey) {
  return props.fieldErrors[errorKey]?.[0] ?? ''
}

function getRowError(assignmentIndex, fieldKey) {
  return getError(`assignments.${assignmentIndex}.${fieldKey}`)
}

function updateAssignment(assignmentIndex, assignmentPatch) {
  emit('update:assignment', { assignmentIndex, assignment: { ...props.assignments[assignmentIndex], ...assignmentPatch } })
}

function isInactiveTemplate(templateId) {
  return props.templateOptions.some((option) => option.value === templateId && option.isInactive === true)
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span class="text-sm font-semibold text-ink">Positions and templates</span>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || assignments.length >= ASSIGNMENTS_MAX" @click="emit('add')">
        <Plus :size="16" aria-hidden="true" />
        Add row
      </button>
    </div>
    <div class="flex flex-col gap-2 rounded-md border border-line bg-parchment p-3 sm:flex-row sm:items-end">
      <div class="sm:flex-1">
        <label for="cycle-bulk-template" class="mb-1 block text-xs font-semibold text-ink-muted">Template for the remaining positions</label>
        <select
          id="cycle-bulk-template"
          :value="bulkTemplateId"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          @change="emit('update:bulkTemplateId', $event.target.value)"
        >
          <option value="">{{ CHOOSE_LABEL }}</option>
          <option v-for="option in templateOptions.filter((templateOption) => !templateOption.isInactive)" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || bulkTemplateId === ''" @click="emit('map-remaining')">
        Map remaining positions
      </button>
    </div>
    <p v-if="getError('assignments')" :class="ERROR_CLASS">{{ getError('assignments') }}</p>
    <div class="overflow-x-auto">
      <table class="w-full min-w-xl text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CLASS">Template</th>
            <th scope="col" :class="HEADER_CLASS">Position</th>
            <th scope="col" :class="HEADER_CLASS">Employment type</th>
            <th scope="col" :class="HEADER_CLASS"><span class="sr-only">Remove</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(assignment, assignmentIndex) in assignments" :key="assignmentIndex" class="border-t border-line align-top">
            <td class="px-2 py-2">
              <label :for="`cycle-row-${assignmentIndex}-template`" class="sr-only">Template for row {{ assignmentIndex + 1 }}</label>
              <select
                :id="`cycle-row-${assignmentIndex}-template`"
                :value="assignment.review_template_id"
                :class="INPUT_CLASS"
                :disabled="isDisabled"
                :aria-invalid="Boolean(getRowError(assignmentIndex, 'review_template_id'))"
                @change="updateAssignment(assignmentIndex, { review_template_id: $event.target.value })"
              >
                <option value="">{{ CHOOSE_LABEL }}</option>
                <option v-for="option in templateOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
              <span v-if="isInactiveTemplate(assignment.review_template_id)" :class="INACTIVE_CHIP_CLASS">Inactive</span>
              <p v-if="getRowError(assignmentIndex, 'review_template_id')" :class="ERROR_CLASS">{{ getRowError(assignmentIndex, 'review_template_id') }}</p>
            </td>
            <td class="px-2 py-2">
              <label :for="`cycle-row-${assignmentIndex}-position`" class="sr-only">Position for row {{ assignmentIndex + 1 }}</label>
              <select
                :id="`cycle-row-${assignmentIndex}-position`"
                :value="assignment.position_id"
                :class="INPUT_CLASS"
                :disabled="isDisabled"
                :aria-invalid="Boolean(getRowError(assignmentIndex, 'position_id'))"
                @change="updateAssignment(assignmentIndex, { position_id: $event.target.value })"
              >
                <option value="">{{ CHOOSE_LABEL }}</option>
                <option v-for="option in positionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
              <p v-if="getRowError(assignmentIndex, 'position_id')" :class="ERROR_CLASS">{{ getRowError(assignmentIndex, 'position_id') }}</p>
            </td>
            <td class="px-2 py-2">
              <label :for="`cycle-row-${assignmentIndex}-type`" class="sr-only">Employment type for row {{ assignmentIndex + 1 }}</label>
              <select
                :id="`cycle-row-${assignmentIndex}-type`"
                :value="assignment.employment_type"
                :class="INPUT_CLASS"
                :disabled="isDisabled"
                @change="updateAssignment(assignmentIndex, { employment_type: $event.target.value })"
              >
                <option value="">{{ ANY_TYPE_LABEL }}</option>
                <option v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
              <p v-if="getRowError(assignmentIndex, 'employment_type')" :class="ERROR_CLASS">{{ getRowError(assignmentIndex, 'employment_type') }}</p>
            </td>
            <td class="px-2 py-2 text-right">
              <button
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                :disabled="isDisabled || assignments.length <= 1"
                :aria-label="`Remove row ${assignmentIndex + 1}`"
                @click="emit('remove', assignmentIndex)"
              >
                <Trash2 :size="16" aria-hidden="true" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
