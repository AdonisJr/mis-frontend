<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import DtrDayCell from '@/components/DtrDayCell.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyDailyRecords } from '@/services/meService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatMonthLabel, getManilaMonth, shiftMonth } from '@/utils/leaveCalendarDisplay.js'
import { OWN_DTR_COLUMNS, buildOwnDtrParams, buildOwnDtrRows } from '@/utils/selfServiceDisplay.js'

const ROW_KEY = 'key'
const PREVIOUS_STEP = -1
const NEXT_STEP = 1
const EMPTY_TEXT = 'No records for this month.'
const LOAD_FAILED_MESSAGE = 'Could not load your time record.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const month = ref(getManilaMonth(getManilaTodayIso(new Date())))
const dtrResponse = ref(null)
const isLoading = ref(false)
let listRequestId = 0

const toast = useToast()

const dtrRows = computed(() => buildOwnDtrRows(dtrResponse.value))
const monthLabel = computed(() => formatMonthLabel(month.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRecords() {
  const dtrParams = buildOwnDtrParams(month.value)
  if (dtrParams === null) return
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const recordsResponse = await fetchMyDailyRecords(dtrParams)
    if (requestId !== listRequestId) return
    dtrResponse.value = recordsResponse
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeMonth(monthStep) {
  month.value = shiftMonth(month.value, monthStep)
  loadRecords()
}

onMounted(loadRecords)
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isLoading" @click="changeMonth(PREVIOUS_STEP)">
        <ChevronLeft :size="16" aria-hidden="true" />
        Previous
      </button>
      <h2 class="text-sm font-bold text-ink" aria-live="polite">{{ monthLabel }}</h2>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isLoading" @click="changeMonth(NEXT_STEP)">
        Next
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>
    <DataTable :columns="OWN_DTR_COLUMNS" :rows="dtrRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.dateText }}</span></template>
      <template #cell-record="{ row }"><DtrDayCell :cell="row.cell" /></template>
    </DataTable>
  </div>
</template>
