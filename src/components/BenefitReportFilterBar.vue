<script setup>
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  planOptions: { type: Array, default: () => [] },
  planId: { type: String, required: true },
  asOf: { type: String, default: null },
  asOfError: { type: String, default: '' },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:planId', 'update:asOf'])
</script>

<template>
  <div class="border-b border-line px-4 py-3 print:hidden">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
      <div class="sm:w-72">
        <label :for="`${idPrefix}-plan`" :class="LABEL_CLASS">Plan</label>
        <select
          :id="`${idPrefix}-plan`"
          :value="planId"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          @change="emit('update:planId', $event.target.value)"
        >
          <option value="">Choose a plan</option>
          <option v-for="option in planOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div v-if="asOf !== null" class="sm:w-48">
        <label :for="`${idPrefix}-as-of`" :class="LABEL_CLASS">As of</label>
        <input
          :id="`${idPrefix}-as-of`"
          type="date"
          :value="asOf"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(asOfError)"
          :aria-describedby="asOfError ? `${idPrefix}-as-of-error` : undefined"
          @input="emit('update:asOf', $event.target.value)"
        />
        <p v-if="asOfError" :id="`${idPrefix}-as-of-error`" class="mt-1 text-xs text-danger">{{ asOfError }}</p>
      </div>
      <slot />
    </div>
  </div>
</template>
