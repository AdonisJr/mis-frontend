<script setup>
defineProps({
  rows: { type: Array, required: true },
})
</script>

<template>
  <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <div v-for="row in rows" :key="row.label">
      <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ row.label }}</dt>
      <dd class="mt-0.5 text-sm text-ink">{{ row.value }}</dd>
    </div>
  </dl>
</template>
