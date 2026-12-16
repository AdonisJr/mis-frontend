<script setup>
const NET_PAY_LABEL = 'Net pay'

defineProps({
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <div v-for="item in items" :key="item.key" class="rounded-md border border-line bg-page px-3 py-2">
      <dt class="text-xs text-ink-muted">{{ item.label }}</dt>
      <dd class="text-sm tabular-nums text-ink" :class="item.label === NET_PAY_LABEL ? 'font-bold' : ''">{{ item.text }}</dd>
    </div>
  </dl>
</template>
