<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import PayPeriodPicker from '@/components/PayPeriodPicker.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayPeriods, fetchPaySchedules } from '@/services/payScheduleService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { buildPaySchedulePickerOptions, buildPeriodOptions, findPeriodOn } from '@/utils/dtrDisplay.js'
import { listGenerateYearOptions } from '@/utils/payPeriodDisplay.js'
import { pickDefaultSchedule } from '@/utils/timekeepingSearch.js'

const YEAR_TEXT_LENGTH = 4
const LOAD_SCHEDULES_FAILED_MESSAGE = 'Could not load the pay schedules.'
const LOAD_PERIODS_FAILED_MESSAGE = 'Could not load the pay periods.'

const emit = defineEmits(['select'])

const toast = useToast()

const todayIso = getManilaTodayIso(new Date())
const currentYear = todayIso.slice(0, YEAR_TEXT_LENGTH)
const yearOptions = listGenerateYearOptions(currentYear)
const schedules = ref([])
const periods = ref([])
const scheduleId = ref('')
const year = ref(currentYear)
const periodId = ref('')
const isLoading = ref(false)
let schedulesRequestId = 0
let periodsRequestId = 0

const scheduleOptions = computed(() => buildPaySchedulePickerOptions(schedules.value))
const periodOptions = computed(() => buildPeriodOptions(periods.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function emitSelection() {
  const selectedPeriod = periods.value.find((period) => String(period.id) === periodId.value)
  const selectedSchedule = schedules.value.find((schedule) => String(schedule.id) === scheduleId.value)
  emit('select', selectedPeriod ? { ...selectedPeriod, schedule_name: selectedSchedule?.name ?? '' } : null)
}

async function loadPeriods() {
  const requestId = ++periodsRequestId
  periods.value = []
  periodId.value = ''
  emitSelection()
  if (scheduleId.value === '') return
  isLoading.value = true
  try {
    const periodResponse = await fetchPayPeriods(Number(scheduleId.value), { year: Number(year.value) })
    if (requestId !== periodsRequestId) return
    periods.value = periodResponse?.pay_periods ?? []
    periodId.value = String(findPeriodOn(periods.value, todayIso)?.id ?? '')
    emitSelection()
  } catch (error) {
    if (requestId !== periodsRequestId) return
    toastRequestError(error, LOAD_PERIODS_FAILED_MESSAGE)
  } finally {
    if (requestId === periodsRequestId) isLoading.value = false
  }
}

async function loadSchedules() {
  const requestId = ++schedulesRequestId
  isLoading.value = true
  try {
    const scheduleResponse = await fetchPaySchedules()
    if (requestId !== schedulesRequestId) return
    schedules.value = scheduleResponse?.pay_schedules ?? []
    scheduleId.value = String(pickDefaultSchedule(schedules.value)?.id ?? '')
    await loadPeriods()
  } catch (error) {
    if (requestId !== schedulesRequestId) return
    toastRequestError(error, LOAD_SCHEDULES_FAILED_MESSAGE)
  } finally {
    if (requestId === schedulesRequestId) isLoading.value = false
  }
}

function changeSchedule(nextScheduleId) {
  scheduleId.value = nextScheduleId
  loadPeriods()
}

function changeYear(nextYear) {
  year.value = nextYear
  loadPeriods()
}

function changePeriod(nextPeriodId) {
  periodId.value = nextPeriodId
  emitSelection()
}

onMounted(loadSchedules)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface print:hidden">
    <PayPeriodPicker
      :schedule-id="scheduleId"
      :year="year"
      :period-id="periodId"
      :schedule-options="scheduleOptions"
      :year-options="yearOptions"
      :period-options="periodOptions"
      :is-disabled="isLoading"
      @update:schedule-id="changeSchedule"
      @update:year="changeYear"
      @update:period-id="changePeriod"
    />
  </section>
</template>
