<script setup>
import { useId } from 'vue'
import { CONTRIBUTION_KEYS, CONTRIBUTION_TIMING_OPTIONS, getAgencyLabel } from '@/utils/statutoryTableDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const idPrefix = useId()

function changeTiming(contributionKey, timingValue) {
  emit('update:modelValue', { ...props.modelValue, [contributionKey]: timingValue })
}

function getFieldId(contributionKey) {
  return `${idPrefix}-${contributionKey}`
}

function getErrorId(contributionKey) {
  return `${idPrefix}-${contributionKey}-error`
}

function getDescribedBy(contributionKey) {
  return getFirstFieldError(props.fieldErrors, contributionKey) ? getErrorId(contributionKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="contributionKey in CONTRIBUTION_KEYS" :key="contributionKey">
      <label :for="getFieldId(contributionKey)" class="mb-1 block text-sm font-semibold text-ink">
        {{ getAgencyLabel(contributionKey) }}
      </label>
      <select
        :id="getFieldId(contributionKey)"
        :value="modelValue[contributionKey]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, contributionKey))"
        :aria-describedby="getDescribedBy(contributionKey)"
        @change="changeTiming(contributionKey, $event.target.value)"
      >
        <option v-for="timingOption in CONTRIBUTION_TIMING_OPTIONS" :key="timingOption.value" :value="timingOption.value">
          {{ timingOption.label }}
        </option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, contributionKey)" :id="getErrorId(contributionKey)" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, contributionKey) }}
      </p>
    </div>
  </div>
</template>
