<script setup>
const EMPTY_TEXT = 'No fields.'

defineProps({
  rows: { type: Array, required: true },
})
</script>

<template>
  <p v-if="rows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <div v-else class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment text-xs uppercase tracking-wider text-ink-muted">
        <tr>
          <th scope="col" class="px-3 py-2">Field</th>
          <th scope="col" class="px-3 py-2">Current</th>
          <th scope="col" class="px-3 py-2">Requested</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="valueRow in rows" :key="valueRow.key" class="border-t border-line">
          <th scope="row" class="px-3 py-2 font-semibold text-ink">{{ valueRow.label }}</th>
          <td class="px-3 py-2 text-ink-muted">{{ valueRow.currentText }}</td>
          <td class="px-3 py-2 font-semibold text-ink">{{ valueRow.requestedText }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
