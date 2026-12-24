<script setup>
defineProps({
  eventRows: { type: Array, required: true },
})
</script>

<template>
  <ol class="space-y-1">
    <li v-for="eventRow in eventRows" :key="eventRow.key" class="text-xs text-ink-muted">
      <span class="font-semibold text-ink">{{ eventRow.text }}</span>
      · <span class="tabular-nums">{{ eventRow.timeText }}</span> · {{ eventRow.actorText }}
      <span v-if="eventRow.noteText !== ''" class="block text-ink">{{ eventRow.noteText }}</span>
    </li>
  </ol>
</template>
