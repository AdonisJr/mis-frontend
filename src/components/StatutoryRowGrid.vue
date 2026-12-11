<script setup>
import { useId } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import { OPEN_MONEY_KIND, PERCENT_KIND } from '@/utils/statutoryTableDisplay.js'
import { appendStatutoryRow, removeStatutoryRowAt } from '@/utils/statutoryTableForm.js'

const AMOUNT_MAX_LENGTH = 16
const OPEN_PLACEHOLDER = 'and above'
const CELL_MIN_WIDTH_CLASS = 'min-w-28'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-2 py-1.5 text-right text-sm tabular-nums text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  modelValue: { type: Array, required: true },
  columns: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  rowOffset: { type: Number, default: 0 },
  canChangeRowCount: { type: Boolean, default: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const idPrefix = useId()

function buildCellUpdater(rowIndex, columnKey) {
  return (inputEvent) => {
    const nextValue = inputEvent.target.value
    emit(
      'update:modelValue',
      props.modelValue.map((row, index) => (index === rowIndex ? { ...row, [columnKey]: nextValue } : row)),
    )
  }
}

function addRow() {
  emit('update:modelValue', appendStatutoryRow(props.modelValue, props.columns))
}

function removeRow(rowIndex) {
  emit('update:modelValue', removeStatutoryRowAt(props.modelValue, rowIndex))
}

function getCellError(rowIndex, columnKey) {
  return props.fieldErrors[`rows.${props.rowOffset + rowIndex}.${columnKey}`]?.[0] ?? ''
}

function getCellErrorId(rowIndex, columnKey) {
  return `${idPrefix}-${rowIndex}-${columnKey}-error`
}

function getCellDescribedBy(rowIndex, columnKey) {
  return getCellError(rowIndex, columnKey) ? getCellErrorId(rowIndex, columnKey) : undefined
}

function getPlaceholder(column) {
  return column.kind === OPEN_MONEY_KIND ? OPEN_PLACEHOLDER : undefined
}
</script>

<template>
  <div class="space-y-3">
    <p v-if="fieldErrors.rows" role="alert" class="text-xs text-danger">{{ fieldErrors.rows[0] }}</p>
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment text-xs uppercase tracking-wider text-ink-muted">
          <tr>
            <th v-for="column in columns" :key="column.key" scope="col" class="px-2 py-2">{{ column.label }}</th>
            <th v-if="canChangeRowCount" scope="col" class="px-2 py-2"><span class="sr-only">Remove</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in modelValue" :key="rowIndex" class="border-t border-line align-top">
            <td v-for="column in columns" :key="column.key" :class="CELL_MIN_WIDTH_CLASS" class="px-2 py-2">
              <div class="flex items-center gap-1">
                <input
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  :maxlength="AMOUNT_MAX_LENGTH"
                  :placeholder="getPlaceholder(column)"
                  :value="row[column.key]"
                  :class="INPUT_CLASS"
                  :disabled="isDisabled"
                  :aria-label="`${column.label}, row ${rowIndex + 1}`"
                  :aria-invalid="Boolean(getCellError(rowIndex, column.key))"
                  :aria-describedby="getCellDescribedBy(rowIndex, column.key)"
                  @input="buildCellUpdater(rowIndex, column.key)($event)"
                />
                <span v-if="column.kind === PERCENT_KIND" class="text-ink-muted" aria-hidden="true">%</span>
              </div>
              <p
                v-if="getCellError(rowIndex, column.key)"
                :id="getCellErrorId(rowIndex, column.key)"
                class="mt-1 text-xs text-danger"
              >
                {{ getCellError(rowIndex, column.key) }}
              </p>
            </td>
            <td v-if="canChangeRowCount" class="px-2 py-2">
              <button
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="text-danger"
                :disabled="isDisabled || modelValue.length <= 1"
                :aria-label="`Remove row ${rowIndex + 1}`"
                @click="removeRow(rowIndex)"
              >
                <Trash2 :size="16" aria-hidden="true" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <button v-if="canChangeRowCount" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDisabled" @click="addRow">
      <Plus :size="16" aria-hidden="true" />
      Add bracket
    </button>
  </div>
</template>
