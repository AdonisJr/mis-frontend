<script setup>
const EMPTY_TEXT = 'No balance changes yet.'

defineProps({
  rows: { type: Array, required: true },
})
</script>

<template>
  <p v-if="rows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line rounded-md border border-line">
    <li v-for="entryRow in rows" :key="entryRow.key" class="px-3 py-2 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-semibold text-ink">
          {{ entryRow.typeText }}
          <span class="tabular-nums">{{ entryRow.amountText }}</span>
          <span class="font-normal text-ink-muted">by {{ entryRow.actorName }}</span>
        </span>
        <span class="text-xs tabular-nums text-ink-muted">{{ entryRow.timeText }}</span>
      </div>
      <p v-if="entryRow.reasonText" class="mt-0.5 text-xs text-ink-muted">{{ entryRow.reasonText }}</p>
    </li>
  </ul>
</template>
