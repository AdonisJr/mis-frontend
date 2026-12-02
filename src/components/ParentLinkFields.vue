<script setup>
import { computed } from 'vue'
import { Search } from '@lucide/vue'
import { getMobileAccountStatusChip } from '@/utils/mobileAccountDisplay.js'
import { formatMobileNumber } from '@/utils/parentDisplay.js'
import {
  MOBILE_NUMBER_INPUT_MAX_LENGTH,
  PARENT_LINK_MODE_EXISTING,
  PARENT_LINK_MODE_NEW,
  PARENT_RELATIONSHIP_OPTIONS,
} from '@/utils/parentForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

const FIELD_ID_PREFIX = 'parent-link-'
const PARENT_NOT_FOUND_TEXT = 'No parent account uses this mobile number. Open the New parent tab to create one.'
const PREFILL_HINT = "Prefilled from the student's guardian details. Check them before saving."
const RELATIONSHIP_PLACEHOLDER = 'Select relationship'
const FIND_LABEL = 'Find'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  modelValue: { type: Object, required: true },
  linkMode: { type: String, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  foundParent: { type: Object, default: null },
  hasSearched: { type: Boolean, default: false },
  isPrefilled: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
  isSearching: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'find'])

const isNewMode = computed(() => props.linkMode === PARENT_LINK_MODE_NEW)
const isExistingMode = computed(() => props.linkMode === PARENT_LINK_MODE_EXISTING)
const foundChip = computed(() => getMobileAccountStatusChip(props.foundParent?.status))
const isNotFoundShown = computed(() => props.hasSearched && props.foundParent === null)

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey
}

function getFieldError(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey)
}
</script>

<template>
  <div class="space-y-4">
    <div v-if="isNewMode">
      <p v-if="isPrefilled" class="mb-3 text-xs text-ink-muted">{{ PREFILL_HINT }}</p>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        :value="modelValue.name"
        :maxlength="TEXT_MAX_LENGTH"
        :disabled="isDisabled"
        :class="INPUT_CLASS"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getFieldError('name')" :class="ERROR_CLASS">{{ getFieldError('name') }}</p>
    </div>

    <div>
      <label :for="getFieldId('mobile_number')" :class="LABEL_CLASS">Mobile number</label>
      <div class="flex gap-2">
        <input
          :id="getFieldId('mobile_number')"
          type="tel"
          inputmode="tel"
          :value="modelValue.mobile_number"
          :maxlength="MOBILE_NUMBER_INPUT_MAX_LENGTH"
          :disabled="isDisabled"
          :class="INPUT_CLASS"
          @input="updateField('mobile_number', $event.target.value)"
        />
        <button
          v-if="isExistingMode"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled || isSearching"
          @click="emit('find')"
        >
          <Search :size="16" aria-hidden="true" />
          {{ FIND_LABEL }}
        </button>
      </div>
      <p v-if="getFieldError('mobile_number')" :class="ERROR_CLASS">{{ getFieldError('mobile_number') }}</p>
    </div>

    <div v-if="isExistingMode && foundParent !== null" class="rounded-lg border border-line p-3">
      <p class="text-sm font-bold text-ink">{{ foundParent.name }}</p>
      <p class="text-xs tabular-nums text-ink-muted">{{ formatMobileNumber(foundParent.mobile_number) }}</p>
      <span :class="[CHIP_CLASS, foundChip.colorClass]">{{ foundChip.label }}</span>
    </div>
    <p v-if="isExistingMode && isNotFoundShown" class="text-sm text-ink-muted">{{ PARENT_NOT_FOUND_TEXT }}</p>

    <div v-if="isNewMode">
      <label :for="getFieldId('email')" class="mb-1 block text-sm font-semibold text-ink">Email (optional)</label>
      <input
        :id="getFieldId('email')"
        type="email"
        :value="modelValue.email"
        :maxlength="TEXT_MAX_LENGTH"
        :disabled="isDisabled"
        :class="INPUT_CLASS"
        @input="updateField('email', $event.target.value)"
      />
      <p v-if="getFieldError('email')" :class="ERROR_CLASS">{{ getFieldError('email') }}</p>
    </div>

    <div>
      <label :for="getFieldId('relationship')" :class="LABEL_CLASS">Relationship</label>
      <select
        :id="getFieldId('relationship')"
        :value="modelValue.relationship"
        :disabled="isDisabled"
        :class="INPUT_CLASS"
        @change="updateField('relationship', $event.target.value)"
      >
        <option value="">{{ RELATIONSHIP_PLACEHOLDER }}</option>
        <option v-for="relationshipOption in PARENT_RELATIONSHIP_OPTIONS" :key="relationshipOption.value" :value="relationshipOption.value">
          {{ relationshipOption.label }}
        </option>
      </select>
      <p v-if="getFieldError('relationship')" :class="ERROR_CLASS">{{ getFieldError('relationship') }}</p>
    </div>
  </div>
</template>
