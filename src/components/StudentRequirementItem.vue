<script setup>
import { computed } from 'vue'
import RequirementFileControl from '@/components/RequirementFileControl.vue'
import StudentRequirementHistoryList from '@/components/StudentRequirementHistoryList.vue'
import { getRequiredChip } from '@/utils/requirementTypeDisplay.js'
import {
  REQUIREMENT_STATUS_OPTIONS,
  formatReceivedBy,
  getRequirementStatusChip,
} from '@/utils/studentRequirementDisplay.js'
import {
  REQUIREMENT_REMARKS_MAX_LENGTH,
  STATUS_SUBMITTED,
  STATUS_WAIVED,
} from '@/utils/studentRequirementForm.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const HISTORY_SUMMARY = 'History'
const REMARKS_LABEL = 'Remarks'
const WAIVE_REMARKS_LABEL = 'Remarks (required to waive)'
const ORIGINAL_LABEL = 'Original on file (unchecked = photocopy only)'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  requirementItem: { type: Object, required: true },
  itemForm: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  todayIso: { type: String, default: '' },
})

const emit = defineEmits(['update:itemForm', 'save', 'pick-file', 'remove-file', 'view-file'])

const typeId = computed(() => props.requirementItem.requirement_type.id)
const isSubmitted = computed(() => props.itemForm.status === STATUS_SUBMITTED)
const remarksLabel = computed(() => (props.itemForm.status === STATUS_WAIVED ? WAIVE_REMARKS_LABEL : REMARKS_LABEL))
const statusChip = computed(() => getRequirementStatusChip(props.requirementItem.status))
const requiredChip = computed(() => getRequiredChip(props.requirementItem.requirement_type.is_required))

function updateField(fieldKey, fieldValue) {
  emit('update:itemForm', { ...props.itemForm, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}

function getFieldId(fieldKey) {
  return `requirement-${typeId.value}-${fieldKey}`
}
</script>

<template>
  <li class="space-y-3 border-t border-line px-4 py-3 first:border-t-0">
    <div class="flex flex-wrap items-center gap-2">
      <h3 class="text-sm font-bold text-ink">{{ requirementItem.requirement_type.name }}</h3>
      <span class="font-mono text-xs text-ink-muted">{{ requirementItem.requirement_type.code }}</span>
      <span :class="[CHIP_CLASS, requiredChip.colorClass]">{{ requiredChip.label }}</span>
      <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('status')" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          :id="getFieldId('status')"
          :value="itemForm.status"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          @change="updateField('status', $event.target.value)"
        >
          <option v-for="option in REQUIREMENT_STATUS_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
        <p v-if="getFieldError('status')" class="mt-1 text-xs text-danger">{{ getFieldError('status') }}</p>
      </div>
      <div v-if="isSubmitted">
        <label :for="getFieldId('date')" class="mb-1 block text-sm font-semibold text-ink">Date submitted</label>
        <input
          :id="getFieldId('date')"
          type="date"
          :max="todayIso"
          :value="itemForm.date_submitted"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('date_submitted'))"
          @input="updateField('date_submitted', $event.target.value)"
        />
        <p v-if="getFieldError('date_submitted')" class="mt-1 text-xs text-danger">{{ getFieldError('date_submitted') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('remarks')" class="mb-1 block text-sm font-semibold text-ink">{{ remarksLabel }}</label>
      <textarea
        :id="getFieldId('remarks')"
        rows="2"
        :maxlength="REQUIREMENT_REMARKS_MAX_LENGTH"
        :value="itemForm.remarks"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('remarks'))"
        @input="updateField('remarks', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('remarks')" class="mt-1 text-xs text-danger">{{ getFieldError('remarks') }}</p>
    </div>

    <label class="flex items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        :checked="itemForm.is_original"
        :disabled="isDisabled"
        class="size-4 rounded border-line text-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
        @change="updateField('is_original', $event.target.checked)"
      />
      {{ ORIGINAL_LABEL }}
    </label>

    <p class="text-xs text-ink-muted">Received by: {{ formatReceivedBy(requirementItem) }}</p>

    <RequirementFileControl
      :file="requirementItem.file"
      :file-error="getFieldError('file')"
      :is-disabled="isDisabled"
      @pick="emit('pick-file', $event)"
      @remove="emit('remove-file')"
      @view="emit('view-file')"
    />

    <details class="text-sm">
      <summary class="cursor-pointer font-semibold text-ink">{{ HISTORY_SUMMARY }}</summary>
      <div class="mt-2">
        <StudentRequirementHistoryList :history="requirementItem.history" />
      </div>
    </details>

    <div class="flex justify-end">
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isDisabled" @click="emit('save')">Save</button>
    </div>
  </li>
</template>
