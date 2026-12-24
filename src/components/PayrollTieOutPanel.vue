<script setup>
const TERM_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const ROW_CLASS = 'grid gap-x-4 gap-y-1 border-t border-line py-2 text-sm sm:grid-cols-[1.4fr_1.6fr_1fr_1fr_1fr]'
const HEADINGS = Object.freeze(['Item', 'Accounts', 'Report', 'Ledger', 'Difference'])

defineProps({
  panel: { type: Object, required: true },
})
</script>

<template>
  <section class="break-inside-avoid border-t border-line px-4 py-3">
    <div class="flex items-center gap-2">
      <h3 class="text-sm font-bold text-ink">Tie-out</h3>
      <span class="inline-block rounded-full px-2.5 py-0.5 text-xs font-bold" :class="panel.chip.colorClass">
        {{ panel.chip.label }}
      </span>
    </div>
    <div class="mt-2 hidden gap-x-4 sm:grid sm:grid-cols-[1.4fr_1.6fr_1fr_1fr_1fr]">
      <span v-for="heading in HEADINGS" :key="heading" :class="TERM_CLASS">{{ heading }}</span>
    </div>
    <div v-for="tieOutRow in panel.rows" :key="tieOutRow.key" :class="ROW_CLASS">
      <span class="font-semibold text-ink">{{ tieOutRow.labelText }}</span>
      <span class="text-ink-muted">{{ tieOutRow.accountText }}</span>
      <span class="tabular-nums text-ink">{{ tieOutRow.reportText }}</span>
      <span class="tabular-nums text-ink">{{ tieOutRow.ledgerText }}</span>
      <span class="font-bold tabular-nums" :class="tieOutRow.hasDifference ? 'text-danger' : 'text-ink'">{{ tieOutRow.differenceText }}</span>
    </div>
    <p v-if="panel.message" class="mt-2 text-sm text-ink-muted">{{ panel.message }}</p>
  </section>
</template>
