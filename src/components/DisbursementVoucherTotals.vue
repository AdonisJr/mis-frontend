<script setup>
import { computed } from 'vue'
import { formatPesoFromCents } from '@/utils/moneyDisplay.js'

const props = defineProps({
  voucherTotals: { type: Object, required: true },
})

const isNetPositive = computed(() => props.voucherTotals.netCents > 0)
const netText = computed(() => formatPesoFromCents(Math.max(props.voucherTotals.netCents, 0)))
</script>

<template>
  <dl class="space-y-1 rounded-md border border-line bg-page px-3 py-2 text-sm tabular-nums" aria-live="polite">
    <div class="flex justify-between gap-3">
      <dt class="text-ink-muted">Gross</dt>
      <dd class="text-ink">{{ formatPesoFromCents(voucherTotals.grossCents) }}</dd>
    </div>
    <div class="flex justify-between gap-3">
      <dt class="text-ink-muted">Withholding</dt>
      <dd class="text-ink">{{ formatPesoFromCents(voucherTotals.withholdingCents) }}</dd>
    </div>
    <div class="flex justify-between gap-3 border-t border-line pt-1 font-bold">
      <dt class="text-ink">Net</dt>
      <dd :class="isNetPositive ? 'text-ink' : 'text-danger'">{{ netText }}</dd>
    </div>
  </dl>
</template>
