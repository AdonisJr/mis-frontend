<script setup>
defineProps({
  eventRows: { type: Array, required: true },
})
</script>

<template>
  <ol class="divide-y divide-line">
    <li v-for="eventRow in eventRows" :key="eventRow.key" class="px-4 py-2.5 text-sm">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <p class="font-semibold text-ink">
          {{ eventRow.label }}
          <span v-if="eventRow.reviewerText" class="font-normal text-ink-muted">· {{ eventRow.reviewerText }}</span>
        </p>
        <p class="text-xs tabular-nums text-ink-muted">{{ eventRow.timeText }}</p>
      </div>
      <p class="text-xs text-ink-muted">By {{ eventRow.actorText }}</p>
      <p v-if="eventRow.note" class="mt-1 text-sm text-ink">{{ eventRow.note }}</p>
    </li>
  </ol>
</template>
