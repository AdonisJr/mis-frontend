<script setup>
import { PAY_ITEM_KIND_OPTIONS, TAXABLE_OPTIONS } from '@/utils/payItemTypeDisplay.js'
import { PAY_ITEM_CODE_MAX_LENGTH, PAY_ITEM_NAME_MAX_LENGTH } from '@/utils/payItemTypeForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'pay-item-type-'
const FLAG_FIELDS = Object.freeze([
  { key: 'is_thirteenth_month_basic', label: 'Counts toward 13th month pay' },
  { key: 'is_sss_base', label: 'SSS contribution base' },
  { key: 'is_philhealth_base', label: 'PhilHealth contribution base' },
  { key: 'is_pagibig_base', label: 'Pag-IBIG contribution base' },
])
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  accountOptions: { type: Array, default: () => [] },
  isSystem: { type: Boolean, default: false },
  isUsed: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change-kind'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function changeKind(nextKind) {
  emit('change-kind', nextKind)
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('kind')" class="mb-1 block text-sm font-semibold text-ink">Kind</label>
      <select
        :id="getFieldId('kind')"
        :value="modelValue.kind"
        :class="INPUT_CLASS"
        :disabled="isDisabled || isSystem || isUsed"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'kind'))"
        :aria-describedby="getDescribedBy('kind')"
        @change="changeKind($event.target.value)"
      >
        <option v-for="option in PAY_ITEM_KIND_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'kind')" :id="getErrorId('kind')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'kind') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('code')" class="mb-1 block text-sm font-semibold text-ink">Code</label>
      <input
        :id="getFieldId('code')"
        type="text"
        autocomplete="off"
        :maxlength="PAY_ITEM_CODE_MAX_LENGTH"
        :value="modelValue.code"
        :class="INPUT_CLASS"
        class="font-mono uppercase"
        :disabled="isDisabled || isSystem"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'code'))"
        :aria-describedby="getDescribedBy('code')"
        @input="updateField('code', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'code')" :id="getErrorId('code')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'code') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        autocomplete="off"
        :maxlength="PAY_ITEM_NAME_MAX_LENGTH"
        :value="modelValue.name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'name'))"
        :aria-describedby="getDescribedBy('name')"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'name')" :id="getErrorId('name')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'name') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('taxable')" class="mb-1 block text-sm font-semibold text-ink">Tax treatment</label>
      <select
        :id="getFieldId('taxable')"
        :value="modelValue.taxable"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'taxable'))"
        :aria-describedby="getDescribedBy('taxable')"
        @change="updateField('taxable', $event.target.value)"
      >
        <option v-for="option in TAXABLE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'taxable')" :id="getErrorId('taxable')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'taxable') }}
      </p>
    </div>

    <fieldset class="space-y-2">
      <legend class="mb-1 text-sm font-semibold text-ink">Counts toward</legend>
      <label v-for="flagField in FLAG_FIELDS" :key="flagField.key" class="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          :checked="modelValue[flagField.key]"
          :disabled="isDisabled"
          class="size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          @change="updateField(flagField.key, $event.target.checked)"
        />
        {{ flagField.label }}
      </label>
    </fieldset>

    <div>
      <label :for="getFieldId('account_id')" class="mb-1 block text-sm font-semibold text-ink">GL account</label>
      <select
        :id="getFieldId('account_id')"
        :value="modelValue.account_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'account_id'))"
        :aria-describedby="getDescribedBy('account_id')"
        @change="updateField('account_id', $event.target.value)"
      >
        <option value="">Choose an account</option>
        <option v-for="option in accountOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'account_id')" :id="getErrorId('account_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'account_id') }}
      </p>
    </div>
  </div>
</template>
