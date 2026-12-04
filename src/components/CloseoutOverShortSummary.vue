<script setup>
import { computed } from 'vue'
import { getOverShortChip } from '@/utils/closeoutDisplay.js'
import { formatPesoFromCents, formatSignedPesoFromCents } from '@/utils/moneyDisplay.js'

const EXPECTED_LABEL = 'Expected cash and checks'
const COUNTED_LABEL = 'Counted cash and checks'
const OVER_SHORT_LABEL = 'Over / short'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LABEL_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'

const props = defineProps({
  expectedCents: { type: Number, required: true },
  countedCents: { type: Number, required: true },
  overShortCents: { type: Number, required: true },
})

const overShortChip = computed(() => getOverShortChip(props.overShortCents))
</script>

<template>
  <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-live="polite">
    <div class="rounded-lg border border-line bg-surface px-4 py-3">
      <dt :class="LABEL_CLASS">{{ EXPECTED_LABEL }}</dt>
      <dd class="text-lg font-bold tabular-nums text-ink">{{ formatPesoFromCents(expectedCents) }}</dd>
    </div>
    <div class="rounded-lg border border-line bg-surface px-4 py-3">
      <dt :class="LABEL_CLASS">{{ COUNTED_LABEL }}</dt>
      <dd class="text-lg font-bold tabular-nums text-ink">{{ formatPesoFromCents(countedCents) }}</dd>
    </div>
    <div class="rounded-lg border border-line bg-surface px-4 py-3">
      <dt :class="LABEL_CLASS">{{ OVER_SHORT_LABEL }}</dt>
      <dd class="flex flex-wrap items-baseline gap-2">
        <span class="text-lg font-bold tabular-nums text-ink">{{ formatSignedPesoFromCents(overShortCents) }}</span>
        <span v-if="overShortChip" :class="[CHIP_CLASS, overShortChip.colorClass]">{{ overShortChip.label }}</span>
      </dd>
    </div>
  </dl>
</template>
