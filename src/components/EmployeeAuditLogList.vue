<script setup>
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatAuditLine } from '@/utils/employeeHistoryDisplay.js'

const EMPTY_TEXT = 'No audit entries yet.'

defineProps({
  auditLogs: { type: Array, required: true },
})

function formatTimestamp(createdAt) {
  const timestamp = new Date(createdAt)
  return Number.isNaN(timestamp.getTime()) ? NO_VALUE_LABEL : timestamp.toLocaleString()
}
</script>

<template>
  <p v-if="auditLogs.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line rounded-md border border-line">
    <li v-for="auditLog in auditLogs" :key="auditLog.id" class="px-3 py-2 text-sm">
      <p class="text-ink">{{ formatAuditLine(auditLog) }}</p>
      <p class="text-xs text-ink-muted tabular-nums">
        {{ formatTimestamp(auditLog.created_at) }}<span v-if="auditLog.ip_address"> · {{ auditLog.ip_address }}</span>
      </p>
    </li>
  </ul>
</template>
