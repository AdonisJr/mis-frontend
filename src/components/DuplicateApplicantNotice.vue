<script setup>
import { RouterLink } from 'vue-router'

const LINK_CLASS =
  'font-semibold underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

defineProps({
  warningItems: { type: Array, required: true },
})
</script>

<template>
  <div class="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
    <p class="font-bold">Possible duplicate applicants</p>
    <ul class="mt-1 space-y-1">
      <li v-for="item in warningItems" :key="item.key">
        <RouterLink :to="item.to" :class="LINK_CLASS">{{ item.name }}</RouterLink>
        <span class="block text-xs">{{ item.detailText }}</span>
        <span class="block text-xs font-semibold">{{ item.matchText }}</span>
      </li>
    </ul>
  </div>
</template>
