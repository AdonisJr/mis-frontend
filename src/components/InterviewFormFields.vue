<script setup>
import InterviewRatingInput from '@/components/InterviewRatingInput.vue'
import {
  INTERVIEWERS_MAX_LENGTH,
  INTERVIEW_NOTES_MAX_LENGTH,
  RECOMMENDATION_MAX_LENGTH,
} from '@/utils/interviewForm.js'

const FIELD_ID_PREFIX = 'interview-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}

function getDateError() {
  return getFieldError('interview_date') || getFieldError('scheduled_at')
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFieldError(fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('interview_date')" :class="LABEL_CLASS">Date</label>
        <input
          :id="getFieldId('interview_date')"
          type="date"
          :value="modelValue.interview_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getDateError())"
          :aria-describedby="getDateError() ? getErrorId('interview_date') : undefined"
          @input="updateField('interview_date', $event.target.value)"
        />
        <p v-if="getDateError()" :id="getErrorId('interview_date')" :class="ERROR_CLASS">{{ getDateError() }}</p>
      </div>
      <div>
        <label :for="getFieldId('interview_time')" :class="LABEL_CLASS">Time</label>
        <input
          :id="getFieldId('interview_time')"
          type="time"
          :value="modelValue.interview_time"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('interview_time'))"
          :aria-describedby="getDescribedBy('interview_time')"
          @input="updateField('interview_time', $event.target.value)"
        />
        <p v-if="getFieldError('interview_time')" :id="getErrorId('interview_time')" :class="ERROR_CLASS">{{ getFieldError('interview_time') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('interviewers')" :class="LABEL_CLASS">Interviewers</label>
      <input
        :id="getFieldId('interviewers')"
        type="text"
        :maxlength="INTERVIEWERS_MAX_LENGTH"
        :value="modelValue.interviewers"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('interviewers'))"
        :aria-describedby="getDescribedBy('interviewers')"
        @input="updateField('interviewers', $event.target.value)"
      />
      <p v-if="getFieldError('interviewers')" :id="getErrorId('interviewers')" :class="ERROR_CLASS">{{ getFieldError('interviewers') }}</p>
    </div>

    <div>
      <span :class="LABEL_CLASS">Rating <span class="font-normal text-ink-muted">(optional)</span></span>
      <InterviewRatingInput
        :model-value="modelValue.rating"
        :id-prefix="FIELD_ID_PREFIX"
        :is-disabled="isDisabled"
        @update:model-value="updateField('rating', $event)"
      />
      <p v-if="getFieldError('rating')" :class="ERROR_CLASS">{{ getFieldError('rating') }}</p>
    </div>

    <div>
      <label :for="getFieldId('recommendation')" :class="LABEL_CLASS">Recommendation <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('recommendation')"
        rows="2"
        :maxlength="RECOMMENDATION_MAX_LENGTH"
        :value="modelValue.recommendation"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('recommendation'))"
        :aria-describedby="getDescribedBy('recommendation')"
        @input="updateField('recommendation', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('recommendation')" :id="getErrorId('recommendation')" :class="ERROR_CLASS">{{ getFieldError('recommendation') }}</p>
    </div>

    <div>
      <label :for="getFieldId('notes')" :class="LABEL_CLASS">Notes <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('notes')"
        rows="3"
        :maxlength="INTERVIEW_NOTES_MAX_LENGTH"
        :value="modelValue.notes"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('notes'))"
        :aria-describedby="getDescribedBy('notes')"
        @input="updateField('notes', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('notes')" :id="getErrorId('notes')" :class="ERROR_CLASS">{{ getFieldError('notes') }}</p>
    </div>
  </div>
</template>
