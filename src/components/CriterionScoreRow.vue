<script setup>
import InterviewRatingInput from '@/components/InterviewRatingInput.vue'
import { COMMENT_MAX_LENGTH } from '@/utils/performanceReviewForm.js'

const NOT_SCORED_LABEL = 'Not scored'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  criterion: { type: Object, required: true },
  scaleLabels: { type: Array, default: () => [] },
  modelValue: { type: Object, required: true },
  idPrefix: { type: String, required: true },
  scoreError: { type: String, default: '' },
  commentError: { type: String, default: '' },
  isScoreSaved: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}
</script>

<template>
  <div class="space-y-2 rounded-md border border-line p-3">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <p class="text-sm font-semibold text-ink">{{ criterion.description }}</p>
      <p class="text-xs tabular-nums text-ink-muted">Weight {{ criterion.weight }}%</p>
    </div>
    <InterviewRatingInput
      :model-value="modelValue.score"
      :id-prefix="idPrefix"
      :scale-labels="scaleLabels"
      :empty-label="NOT_SCORED_LABEL"
      :has-empty-option="!isScoreSaved"
      :group-label="`Score for ${criterion.description}`"
      :is-disabled="isDisabled"
      @update:model-value="updateField('score', $event)"
    />
    <p v-if="scoreError" :class="ERROR_CLASS">{{ scoreError }}</p>
    <div>
      <label :for="`${idPrefix}-comment`" class="mb-1 block text-xs font-semibold text-ink-muted">Comment (optional)</label>
      <textarea
        :id="`${idPrefix}-comment`"
        rows="2"
        :maxlength="COMMENT_MAX_LENGTH"
        :value="modelValue.comment"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(commentError)"
        @input="updateField('comment', $event.target.value)"
      ></textarea>
      <p v-if="commentError" :class="ERROR_CLASS">{{ commentError }}</p>
    </div>
  </div>
</template>
