<script setup>
import { computed } from 'vue'
import {
  DENOMINATIONS,
  DENOMINATION_QUANTITY_MAX,
  computeCountedCashCents,
  computeLineCents,
} from '@/utils/closeoutDenominations.js'
import { formatPesoFromCents } from '@/utils/moneyDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const DENOMINATION_HEADER = 'Denomination'
const QUANTITY_HEADER = 'Quantity'
const AMOUNT_HEADER = 'Amount'
const TOTAL_LABEL = 'Counted cash total'
const ERROR_KEY_PREFIX = 'denominations.'
const INPUT_ID_PREFIX = 'denomination-'
const QUANTITY_MAX_DIGITS = String(DENOMINATION_QUANTITY_MAX).length
const INPUT_CLASS =
  'w-24 rounded-md border border-line bg-surface px-3 py-1.5 text-right text-sm tabular-nums text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  counts: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['update:count'])

const gridRows = computed(() =>
  DENOMINATIONS.map((denomination) => ({
    code: denomination.code,
    title: `${denomination.kindLabel} ${denomination.label}`,
    lineText: formatPesoFromCents(computeLineCents(denomination, props.counts[denomination.code])),
    errorText: getFirstFieldError(props.fieldErrors, ERROR_KEY_PREFIX + denomination.code),
  })),
)
const countedCashText = computed(() => formatPesoFromCents(computeCountedCashCents(props.counts)))
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment">
        <tr>
          <th scope="col" class="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {{ DENOMINATION_HEADER }}
          </th>
          <th scope="col" class="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {{ QUANTITY_HEADER }}
          </th>
          <th scope="col" class="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {{ AMOUNT_HEADER }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="gridRow in gridRows" :key="gridRow.code" class="border-t border-line">
          <th scope="row" class="px-4 py-2 text-left font-semibold text-ink">
            <label :for="INPUT_ID_PREFIX + gridRow.code">{{ gridRow.title }}</label>
          </th>
          <td class="px-4 py-2 text-right">
            <input
              :id="INPUT_ID_PREFIX + gridRow.code"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :maxlength="QUANTITY_MAX_DIGITS"
              :value="counts[gridRow.code]"
              :class="INPUT_CLASS"
              :disabled="isReadOnly"
              :aria-invalid="gridRow.errorText !== ''"
              @input="emit('update:count', gridRow.code, $event.target.value)"
            />
            <p v-if="gridRow.errorText !== ''" role="alert" class="mt-1 text-xs text-danger">{{ gridRow.errorText }}</p>
          </td>
          <td class="px-4 py-2 text-right tabular-nums text-ink">{{ gridRow.lineText }}</td>
        </tr>
        <tr class="border-t border-line bg-parchment">
          <th scope="row" colspan="2" class="px-4 py-2.5 text-left font-bold text-ink">{{ TOTAL_LABEL }}</th>
          <td class="px-4 py-2.5 text-right font-bold tabular-nums text-ink">{{ countedCashText }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
