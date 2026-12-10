<script setup>
import { computed } from 'vue'
import { buildHistoryLine } from '@/utils/studentRequirementDisplay.js'

const EMPTY_TEXT = 'No changes yet.'

const props = defineProps({
  history: { type: Array, default: () => [] },
})

const historyLines = computed(() => props.history.map(buildHistoryLine))
</script>

<template>
  <p v-if="historyLines.length === 0" class="text-xs text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="space-y-1 text-xs text-ink">
    <li v-for="historyLine in historyLines" :key="historyLine.key">
      <span class="font-semibold">{{ historyLine.statusText }}</span>
      <span v-if="historyLine.changedText"> · {{ historyLine.changedText }}</span>
      · {{ historyLine.byText }} · <span class="tabular-nums text-ink-muted">{{ historyLine.whenText }}</span>
    </li>
  </ul>
</template>
