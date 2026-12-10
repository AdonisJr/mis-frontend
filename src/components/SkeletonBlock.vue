<script setup>
const BASE_CLASS =
  'relative inline-block overflow-hidden align-middle after:absolute after:inset-y-0 after:left-0 after:w-1/2 after:bg-surface/60 motion-safe:after:animate-shimmer motion-reduce:after:hidden'

defineProps({
  widthClass: { type: String, default: 'w-full' },
  heightClass: { type: String, default: 'h-4' },
  radiusClass: { type: String, default: 'rounded-md' },
  colorClass: { type: String, default: 'bg-parchment' },
})
</script>

<template>
  <span aria-hidden="true" :class="[BASE_CLASS, widthClass, heightClass, radiusClass, colorClass]" />
</template>
