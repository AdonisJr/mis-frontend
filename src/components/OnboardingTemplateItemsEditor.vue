<script setup>
import { Plus, Trash2 } from '@lucide/vue'
import { ONBOARDING_ITEM_KIND_OPTIONS } from '@/utils/onboardingDisplay.js'
import { ITEM_LABEL_MAX_LENGTH, TEMPLATE_ITEMS_MAX, TEMPLATE_ITEMS_MIN } from '@/utils/onboardingTemplateForm.js'

const KIND_DOCUMENT = 'document'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  items: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  documentTypeOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:item', 'add', 'remove'])

function getItemError(itemIndex, fieldKey) {
  return props.fieldErrors[`items.${itemIndex}.${fieldKey}`]?.[0] ?? ''
}

function updateItem(itemIndex, itemPatch) {
  emit('update:item', { itemIndex, itemPatch })
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm font-semibold text-ink">Checklist items</span>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || items.length >= TEMPLATE_ITEMS_MAX" @click="emit('add')">
        <Plus :size="16" aria-hidden="true" />
        Add item
      </button>
    </div>
    <p v-if="fieldErrors.items" class="text-xs text-danger">{{ fieldErrors.items[0] }}</p>
    <ol class="space-y-3">
      <li v-for="(item, itemIndex) in items" :key="itemIndex" class="space-y-2 rounded-md border border-line p-3">
        <div class="flex items-start gap-2">
          <div class="flex-1">
            <label :for="`template-item-${itemIndex}-label`" class="mb-1 block text-xs font-semibold text-ink-muted">Item {{ itemIndex + 1 }}</label>
            <input
              :id="`template-item-${itemIndex}-label`"
              type="text"
              :maxlength="ITEM_LABEL_MAX_LENGTH"
              :value="item.label"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-invalid="Boolean(getItemError(itemIndex, 'label'))"
              @input="updateItem(itemIndex, { label: $event.target.value })"
            />
            <p v-if="getItemError(itemIndex, 'label')" :class="ERROR_CLASS">{{ getItemError(itemIndex, 'label') }}</p>
          </div>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="mt-5"
            :disabled="isDisabled || items.length <= TEMPLATE_ITEMS_MIN"
            :aria-label="`Remove item ${itemIndex + 1}`"
            @click="emit('remove', itemIndex)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label :for="`template-item-${itemIndex}-kind`" class="mb-1 block text-xs font-semibold text-ink-muted">Kind</label>
            <select
              :id="`template-item-${itemIndex}-kind`"
              :value="item.kind"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              @change="updateItem(itemIndex, { kind: $event.target.value })"
            >
              <option v-for="option in ONBOARDING_ITEM_KIND_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <p v-if="getItemError(itemIndex, 'kind')" :class="ERROR_CLASS">{{ getItemError(itemIndex, 'kind') }}</p>
          </div>
          <div v-if="item.kind === KIND_DOCUMENT">
            <label :for="`template-item-${itemIndex}-type`" class="mb-1 block text-xs font-semibold text-ink-muted">Document type</label>
            <select
              :id="`template-item-${itemIndex}-type`"
              :value="item.hr_document_type_id"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-invalid="Boolean(getItemError(itemIndex, 'hr_document_type_id'))"
              @change="updateItem(itemIndex, { hr_document_type_id: $event.target.value })"
            >
              <option value="">Choose…</option>
              <option v-for="option in documentTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <p v-if="getItemError(itemIndex, 'hr_document_type_id')" :class="ERROR_CLASS">{{ getItemError(itemIndex, 'hr_document_type_id') }}</p>
          </div>
        </div>
      </li>
    </ol>
  </div>
</template>
