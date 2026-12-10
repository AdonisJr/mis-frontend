<script setup>
import { computed } from 'vue'
import DashboardBarChart from '@/components/DashboardBarChart.vue'
import DashboardStatCard from '@/components/DashboardStatCard.vue'
import DataTable from '@/components/DataTable.vue'
import { DASHBOARD_SCAN_COLUMNS, buildAttendanceCards, buildRecentScanRows } from '@/utils/dashboardCards.js'
import { buildHourlyScanSeries, summarizeHourlyScans } from '@/utils/dashboardCharts.js'
import { getAttendanceScanDirectionChip } from '@/utils/attendanceDisplay.js'

const SCANS_EMPTY_TEXT = 'No scans yet today.'
const ROW_KEY = 'key'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const props = defineProps({
  attendance: { type: Object, required: true },
})

const cards = computed(() => buildAttendanceCards(props.attendance))
const hourlySeries = computed(() => buildHourlyScanSeries(props.attendance.scans_per_hour))
const hourlySummary = computed(() => summarizeHourlyScans(hourlySeries.value))
const scanRows = computed(() => buildRecentScanRows(props.attendance))
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <DashboardStatCard v-for="card in cards" :key="card.key" :card="card" />
    </div>
    <DashboardBarChart title="Scans per hour" :series="hourlySeries" :summary="hourlySummary" />
    <DataTable :columns="DASHBOARD_SCAN_COLUMNS" :rows="scanRows" :row-key="ROW_KEY" :empty-text="SCANS_EMPTY_TEXT">
      <template #cell-student="{ row }">{{ row.studentName }}</template>
      <template #cell-grade_section="{ row }">{{ row.gradeSection }}</template>
      <template #cell-direction="{ row }">
        <span :class="[CHIP_CLASS, getAttendanceScanDirectionChip(row.direction).colorClass]">
          {{ getAttendanceScanDirectionChip(row.direction).label }}
        </span>
      </template>
      <template #cell-time="{ row }">
        <span class="tabular-nums">{{ row.timeText }}</span>
      </template>
    </DataTable>
  </div>
</template>
