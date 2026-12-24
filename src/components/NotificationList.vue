<script setup>
const EMPTY_TEXT = 'No notifications.'
const NEW_CHIP_LABEL = 'New'
const NEW_CHIP_CLASS = 'rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, required: true },
  isBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['read', 'open'])
</script>

<template>
  <p v-if="rows.length === 0" class="px-4 py-6 text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line">
    <li v-for="notificationRow in rows" :key="notificationRow.key" class="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
      <div class="min-w-0 flex-1">
        <p class="flex flex-wrap items-center gap-2 text-sm text-ink">
          <span :class="notificationRow.isUnread ? 'font-bold' : 'font-semibold'">{{ notificationRow.title }}</span>
          <span v-if="notificationRow.isUnread" :class="NEW_CHIP_CLASS">{{ NEW_CHIP_LABEL }}</span>
        </p>
        <p class="mt-0.5 text-sm text-ink">{{ notificationRow.body }}</p>
        <p class="mt-0.5 text-xs tabular-nums text-ink-muted">{{ notificationRow.kindText }} · {{ notificationRow.timeText }}</p>
      </div>
      <div class="flex gap-2">
        <button
          v-if="notificationRow.routeName"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isBusy"
          @click="emit('open', notificationRow)"
        >
          Open
        </button>
        <button
          v-if="notificationRow.isUnread"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isBusy"
          @click="emit('read', notificationRow)"
        >
          Mark read
        </button>
      </div>
    </li>
  </ul>
</template>
