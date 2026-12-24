<script setup>
import { computed } from 'vue'

const YEAR_MAX_LENGTH = 4
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  year: { type: String, required: true },
  yearError: { type: String, default: '' },
  isDisabled: { type: Boolean, default: false },
  idPrefix: { type: String, required: true },
})

const emit = defineEmits(['update:year'])

const yearId = computed(() => `${props.idPrefix}-year`)
const yearErrorId = computed(() => `${props.idPrefix}-year-error`)
</script>

<template>
  <div class="border-b border-line px-4 py-3 print:hidden">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
      <div class="sm:w-32">
        <label :for="yearId" :class="LABEL_CLASS">Year</label>
        <input
          :id="yearId"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :maxlength="YEAR_MAX_LENGTH"
          :value="year"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(yearError)"
          :aria-describedby="yearError ? yearErrorId : undefined"
          @input="emit('update:year', $event.target.value)"
        />
        <p v-if="yearError" :id="yearErrorId" class="mt-1 text-xs text-danger">{{ yearError }}</p>
      </div>
      <slot />
    </div>
  </div>
</template>
