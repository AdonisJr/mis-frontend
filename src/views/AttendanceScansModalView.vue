<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AttendanceScanList from '@/components/AttendanceScanList.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchAttendanceScans } from '@/services/attendanceService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { buildAttendanceScanRows } from '@/utils/attendanceDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'

const MODAL_TITLE = 'Scans'
const LOAD_FAILED_MESSAGE = 'Could not load the scans.'
const CLOSE_LABEL = 'Close'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  attendance: { type: Object, default: null },
})

const emit = defineEmits(['close'])

const scanRows = ref([])
const isScanLoading = ref(false)
const hasScanLoadFailed = ref(false)
let scanRequestId = 0

const toast = useToast()

const isModalOpen = computed(() => props.attendance !== null)
const studentName = computed(() => formatEnrollmentStudentName(props.attendance?.student))
const scanDateLabel = computed(() => formatDisplayDate(props.attendance?.date))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadScans(attendanceId) {
  const requestId = ++scanRequestId
  isScanLoading.value = true
  try {
    const scanResponse = await fetchAttendanceScans(attendanceId)
    if (requestId !== scanRequestId) return
    scanRows.value = buildAttendanceScanRows(scanResponse?.scans)
  } catch (error) {
    if (requestId !== scanRequestId) return
    hasScanLoadFailed.value = true
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === scanRequestId) isScanLoading.value = false
  }
}

function closeModal() {
  emit('close')
}

watch(
  () => props.attendance?.attendance_id,
  (attendanceId) => {
    // any change drops the previous row's scans and ignores its late response
    scanRequestId += 1
    scanRows.value = []
    hasScanLoadFailed.value = false
    isScanLoading.value = false
    if (!Number.isInteger(attendanceId)) return
    loadScans(attendanceId)
  },
  { immediate: true },
)
</script>

<template>
  <Modal :is-open="isModalOpen" :title="MODAL_TITLE" @close="closeModal">
    <div class="space-y-3">
      <div>
        <p class="text-sm font-bold text-ink">{{ studentName }}</p>
        <p class="text-xs text-ink-muted">
          LRN <span class="font-mono">{{ attendance?.student?.lrn }}</span> ·
          <span class="tabular-nums">{{ scanDateLabel }}</span>
        </p>
      </div>
      <p v-if="hasScanLoadFailed" role="alert" class="text-sm text-danger">{{ LOAD_FAILED_MESSAGE }}</p>
      <AttendanceScanList v-else :scan-rows="scanRows" :is-loading="isScanLoading" />
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="closeModal">{{ CLOSE_LABEL }}</button>
    </template>
  </Modal>
</template>
