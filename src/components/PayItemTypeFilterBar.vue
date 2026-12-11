<script setup>
import { PAY_ITEM_KIND_OPTIONS } from '@/utils/payItemTypeDisplay.js'
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

const SEARCH_LABEL = 'Search'
const KIND_FILTER_LABEL = 'Kind'
const ALL_KINDS_LABEL = 'All kinds'
const SEARCH_PLACEHOLDER = 'Type code or name'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  search: { type: String, required: true },
  kind: { type: String, required: true },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:search', 'update:kind'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
    <div class="sm:flex-1">
      <label :for="`${idPrefix}-search`" class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</label>
      <input
        :id="`${idPrefix}-search`"
        type="search"
        :value="search"
        :placeholder="SEARCH_PLACEHOLDER"
        :maxlength="TEXT_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:search', $event.target.value)"
      />
    </div>
    <div class="sm:w-44">
      <label :for="`${idPrefix}-kind-filter`" class="mb-1 block text-sm font-semibold text-ink">{{ KIND_FILTER_LABEL }}</label>
      <select
        :id="`${idPrefix}-kind-filter`"
        :value="kind"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:kind', $event.target.value)"
      >
        <option value="">{{ ALL_KINDS_LABEL }}</option>
        <option v-for="option in PAY_ITEM_KIND_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
