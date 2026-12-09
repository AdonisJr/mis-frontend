<script setup>
import { Ban } from '@lucide/vue'

const EMPTY_TEXT = 'No collections recorded.'
const HEADER_CLASS = 'px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const CHIP_CLASS = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['void'])
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment">
        <tr>
          <th scope="col" :class="HEADER_CLASS">Date</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">Amount</th>
          <th scope="col" :class="HEADER_CLASS">Reference no.</th>
          <th scope="col" :class="HEADER_CLASS">Bank account</th>
          <th scope="col" :class="HEADER_CLASS">Covers</th>
          <th scope="col" :class="HEADER_CLASS">Status</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="rows.length === 0">
          <td colspan="7" class="border-t border-line px-4 py-8 text-center text-ink-muted">{{ EMPTY_TEXT }}</td>
        </tr>
        <tr v-for="row in rows" :key="row.key" class="border-t border-line align-top hover:bg-accent-soft">
          <td class="px-4 py-2.5 tabular-nums text-ink">{{ row.dateText }}</td>
          <td class="px-4 py-2.5 text-right tabular-nums text-ink">{{ row.amountText }}</td>
          <td class="px-4 py-2.5 text-ink">{{ row.referenceText }}</td>
          <td class="px-4 py-2.5 text-ink">
            {{ row.bankAccountText }}
            <span class="block text-xs text-ink-muted">{{ row.recordedByText }}</span>
          </td>
          <td class="px-4 py-2.5 text-ink">{{ row.lineCountText }}</td>
          <td class="px-4 py-2.5">
            <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
            <span v-if="row.voidReasonText" class="mt-1 block text-xs text-ink-muted">{{ row.voidReasonText }}</span>
          </td>
          <td class="px-4 py-2.5">
            <div class="flex justify-end">
              <button
                v-if="row.canVoid"
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="text-danger"
                :disabled="isDisabled"
                :aria-label="`Void collection of ${row.amountText}`"
                @click="emit('void', row)"
              >
                <Ban :size="16" aria-hidden="true" />
                <span class="hidden sm:inline">Void</span>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
