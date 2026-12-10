<script setup>
const BLOCKERS_HEADING = 'Blockers'
const WARNINGS_HEADING = 'Warnings'

defineProps({
  blockers: { type: Array, default: () => [] },
  warnings: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="space-y-3 text-sm">
    <section v-if="blockers.length > 0">
      <h3 class="font-bold text-danger">{{ BLOCKERS_HEADING }}</h3>
      <ul class="list-disc pl-5 text-danger">
        <li v-for="blocker in blockers" :key="blocker.key">{{ blocker.text }}</li>
      </ul>
    </section>
    <section v-if="warnings.length > 0">
      <h3 class="font-bold text-warning">{{ WARNINGS_HEADING }}</h3>
      <ul class="list-disc pl-5 text-warning">
        <li v-for="warning in warnings" :key="warning.key">{{ warning.text }}</li>
      </ul>
    </section>
  </div>
</template>
