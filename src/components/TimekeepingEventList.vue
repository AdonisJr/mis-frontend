<script setup>
const EMPTY_TEXT = 'No history yet.'

defineProps({
  rows: { type: Array, required: true },
})
</script>

<template>
  <p v-if="rows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line rounded-md border border-line">
    <li v-for="eventRow in rows" :key="eventRow.key" class="px-3 py-2 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-semibold text-ink">{{ eventRow.actionText }} <span class="font-normal text-ink-muted">by {{ eventRow.actorName }}</span></span>
        <span class="text-xs tabular-nums text-ink-muted">{{ eventRow.timeText }}</span>
      </div>
      <p v-if="eventRow.payloadText" class="mt-0.5 text-xs tabular-nums text-ink-muted">{{ eventRow.payloadText }}</p>
    </li>
  </ul>
</template>
