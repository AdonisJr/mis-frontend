<script setup>
import InterviewRatingInput from '@/components/InterviewRatingInput.vue'
import { CLASS_LABEL_MAX_LENGTH, OBSERVATION_NOTES_MAX_LENGTH, OBSERVER_MAX_LENGTH } from '@/utils/reviewNotesForm.js'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="`${idPrefix}-observed-on`" :class="LABEL_CLASS">Date</label>
        <input
          :id="`${idPrefix}-observed-on`"
          type="date"
          :value="modelValue.observed_on"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('observed_on'))"
          @input="updateField('observed_on', $event.target.value)"
        />
        <p v-if="getFieldError('observed_on')" :class="ERROR_CLASS">{{ getFieldError('observed_on') }}</p>
      </div>
      <div>
        <label :for="`${idPrefix}-class-label`" :class="LABEL_CLASS">Class</label>
        <input
          :id="`${idPrefix}-class-label`"
          type="text"
          :maxlength="CLASS_LABEL_MAX_LENGTH"
          :value="modelValue.class_label"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('class_label'))"
          @input="updateField('class_label', $event.target.value)"
        />
        <p v-if="getFieldError('class_label')" :class="ERROR_CLASS">{{ getFieldError('class_label') }}</p>
      </div>
    </div>
    <div>
      <label :for="`${idPrefix}-observer`" :class="LABEL_CLASS">Observer</label>
      <input
        :id="`${idPrefix}-observer`"
        type="text"
        :maxlength="OBSERVER_MAX_LENGTH"
        :value="modelValue.observer_name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('observer_name'))"
        @input="updateField('observer_name', $event.target.value)"
      />
      <p v-if="getFieldError('observer_name')" :class="ERROR_CLASS">{{ getFieldError('observer_name') }}</p>
    </div>
    <div>
      <span :class="LABEL_CLASS">Score</span>
      <InterviewRatingInput
        :model-value="modelValue.score"
        :id-prefix="idPrefix"
        group-label="Observation score"
        :has-empty-option="false"
        :is-disabled="isDisabled"
        @update:model-value="updateField('score', $event)"
      />
      <p v-if="getFieldError('score')" :class="ERROR_CLASS">{{ getFieldError('score') }}</p>
    </div>
    <div>
      <label :for="`${idPrefix}-notes`" :class="LABEL_CLASS">Notes <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="`${idPrefix}-notes`"
        rows="3"
        :maxlength="OBSERVATION_NOTES_MAX_LENGTH"
        :value="modelValue.notes"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('notes'))"
        @input="updateField('notes', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('notes')" :class="ERROR_CLASS">{{ getFieldError('notes') }}</p>
    </div>
  </div>
</template>
