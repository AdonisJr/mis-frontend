<script setup>
import { SKELETON_LOADING_LABEL } from '@/utils/skeletonLayout.js'
</script>

<template>
  <div role="status" aria-busy="true" class="print:hidden">
    <span class="sr-only">{{ SKELETON_LOADING_LABEL }}</span>
    <slot />
  </div>
</template>
