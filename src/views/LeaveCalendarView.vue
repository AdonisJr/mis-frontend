<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import LeaveCalendarFilterBar from '@/components/LeaveCalendarFilterBar.vue'
import LeaveCalendarGrid from '@/components/LeaveCalendarGrid.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchLeaveCalendar } from '@/services/leaveRequestService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildCalendarWeeks,
  formatMonthLabel,
  getManilaMonth,
  hasCalendarEntries,
  shiftMonth,
} from '@/utils/leaveCalendarDisplay.js'
import { buildLeaveCalendarParams } from '@/utils/leaveSearch.js'

const SECTION_TITLE = 'Leave calendar'
const EMPTY_TEXT = 'No approved leave this month.'
const LOAD_FAILED_MESSAGE = 'Could not load the leave calendar.'
const DEPARTMENTS_FAILED_MESSAGE = 'Could not load the departments.'

const month = ref(getManilaMonth(getManilaTodayIso(new Date())))
const departmentId = ref('')
const departmentOptions = ref([])
const calendarResponse = ref(null)
const isLoading = ref(false)
let calendarRequestId = 0

const toast = useToast()

const weeks = computed(() => buildCalendarWeeks(month.value, calendarResponse.value))
const monthLabel = computed(() => formatMonthLabel(month.value))
const isMonthEmpty = computed(() => !isLoading.value && !hasCalendarEntries(calendarResponse.value, month.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCalendar() {
  const calendarParams = buildLeaveCalendarParams(month.value, departmentId.value)
  if (calendarParams === null) return
  const requestId = ++calendarRequestId
  isLoading.value = true
  try {
    const loadedResponse = await fetchLeaveCalendar(calendarParams)
    if (requestId !== calendarRequestId) return
    calendarResponse.value = loadedResponse
  } catch (error) {
    if (requestId !== calendarRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === calendarRequestId) isLoading.value = false
  }
}

async function loadDepartments() {
  try {
    const departmentResponse = await fetchAllDepartments({})
    departmentOptions.value = (departmentResponse?.departments ?? []).map((department) => ({
      value: String(department.id),
      label: department.name,
    }))
  } catch (error) {
    toastRequestError(error, DEPARTMENTS_FAILED_MESSAGE)
  }
}

function shiftCalendar(monthStep) {
  month.value = shiftMonth(month.value, monthStep)
  loadCalendar()
}

function changeDepartment(nextDepartmentId) {
  departmentId.value = nextDepartmentId
  loadCalendar()
}

onMounted(() => {
  loadDepartments()
  loadCalendar()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
    </div>
    <LeaveCalendarFilterBar
      :month-label="monthLabel"
      :department-id="departmentId"
      :department-options="departmentOptions"
      @shift="shiftCalendar"
      @update:department-id="changeDepartment"
    />
    <p v-if="isMonthEmpty" class="border-b border-line px-4 py-3 text-sm text-ink-muted" role="status">{{ EMPTY_TEXT }}</p>
    <LeaveCalendarGrid :weeks="weeks" :aria-busy="isLoading" />
  </section>
</template>
