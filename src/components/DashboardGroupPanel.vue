<script setup>
import { DASHBOARD_GROUP_STATUS } from '@/utils/dashboardGroups.js'
import { SKELETON_LOADING_LABEL } from '@/utils/skeletonLayout.js'

const RETRY_LABEL = 'Retry'
const RETRY_CLASS =
  'mt-3 inline-flex items-center rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  status: { type: String, required: true },
  errorMessage: { type: String, default: '' },
  emptyMessage: { type: String, required: true },
  isBusy: { type: Boolean, default: false },
})

defineEmits(['retry'])
</script>

<template>
  <section class="rounded-lg border border-line bg-surface" :aria-busy="isBusy">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ title }}</h2>
      <p v-if="subtitle" class="text-xs text-ink-muted">{{ subtitle }}</p>
    </div>
    <div class="p-4">
      <slot v-if="status === DASHBOARD_GROUP_STATUS.LOADING" name="loading">
        <p role="status" class="sr-only">{{ SKELETON_LOADING_LABEL }}</p>
      </slot>
      <div v-else-if="status === DASHBOARD_GROUP_STATUS.ERROR">
        <p role="alert" class="text-sm text-danger">{{ errorMessage }}</p>
        <button type="button" :class="RETRY_CLASS" @click="$emit('retry')">{{ RETRY_LABEL }}</button>
      </div>
      <p v-else-if="status === DASHBOARD_GROUP_STATUS.EMPTY" class="text-sm text-ink-muted">{{ emptyMessage }}</p>
      <slot v-else />
    </div>
  </section>
</template>
