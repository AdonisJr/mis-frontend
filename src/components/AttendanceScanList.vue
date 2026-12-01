<script setup>
import DataTable from '@/components/DataTable.vue'
import {
  ATTENDANCE_SCAN_COLUMNS,
  formatAttendanceTime,
  getAttendanceScanDirectionChip,
} from '@/utils/attendanceDisplay.js'

const EMPTY_TEXT = 'No scans logged for this day.'
const ROW_KEY = 'key'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

defineProps({
  scanRows: { type: Array, required: true },
  isLoading: { type: Boolean, default: false },
})
</script>

<template>
  <DataTable
    :columns="ATTENDANCE_SCAN_COLUMNS"
    :rows="scanRows"
    :row-key="ROW_KEY"
    :empty-text="EMPTY_TEXT"
    :is-loading="isLoading"
  >
    <template #cell-direction="{ row }">
      <span :class="[CHIP_CLASS, getAttendanceScanDirectionChip(row.direction).colorClass]">
        {{ getAttendanceScanDirectionChip(row.direction).label }}
      </span>
    </template>
    <template #cell-scanned_at="{ row }">
      <span class="tabular-nums">{{ formatAttendanceTime(row.scanned_at) }}</span>
    </template>
  </DataTable>
</template>
