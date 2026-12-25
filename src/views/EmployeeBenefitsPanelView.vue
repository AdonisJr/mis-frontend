<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { CalendarX, Plus, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import BenefitEnrollModalView from '@/views/BenefitEnrollModalView.vue'
import BenefitEnrollmentEndModalView from '@/views/BenefitEnrollmentEndModalView.vue'
import { deleteBenefitEnrollment, fetchEmployeeEnrollments } from '@/services/benefitEnrollmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  EMPLOYEE_ENROLLMENT_COLUMNS,
  buildEmployeeEnrollmentRows,
  buildEnrollmentDeleteMessage,
} from '@/utils/benefitEnrollmentDisplay.js'

const PANEL_TITLE = 'Benefits'
const SHARES_CAPTION = 'Shares are monthly, at the rate in force on the share date.'
const ENROLL_LABEL = 'Enroll'
const DELETE_TITLE = 'Delete enrollment'
const EMPTY_TEXT = 'No benefit enrollments yet.'
const ROW_KEY = 'id'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the benefit enrollments.'
const DELETE_SUCCESS_MESSAGE = 'Enrollment deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the enrollment.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['stale'])

const enrollments = ref([])
const isLoading = ref(false)
const isEnrollOpen = ref(false)
const endingEnrollment = ref(null)
const deletingEnrollment = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const enrollmentRows = computed(() => buildEmployeeEnrollmentRows(enrollments.value))
const deleteMessage = computed(() => buildEnrollmentDeleteMessage(deletingEnrollment.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEnrollments() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchEmployeeEnrollments(props.employeeId)
    if (requestId !== listRequestId) return
    enrollments.value = listResponse?.benefit_enrollments ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

// a row refusal means the page is stale (separated or already ended): the parent reloads it all
function reloadStalePage() {
  endingEnrollment.value = null
  loadEnrollments()
  emit('stale')
}

function handleEnrolled() {
  isEnrollOpen.value = false
  loadEnrollments()
}

function handleEnded() {
  endingEnrollment.value = null
  loadEnrollments()
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingEnrollment.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingEnrollment.value) return
  isDeleting.value = true
  try {
    await deleteBenefitEnrollment(deletingEnrollment.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    loadEnrollments()
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
    reloadStalePage()
  } finally {
    isDeleting.value = false
    deletingEnrollment.value = null
  }
}

watch(() => props.employeeId, loadEnrollments)
onMounted(loadEnrollments)
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
        <p class="text-xs text-ink-muted">{{ SHARES_CAPTION }}</p>
      </div>
      <button v-if="!isReadOnly" type="button" :class="PRIMARY_BUTTON_CLASS" @click="isEnrollOpen = true">
        <Plus :size="16" aria-hidden="true" />
        {{ ENROLL_LABEL }}
      </button>
    </div>
    <DataTable
      :columns="EMPLOYEE_ENROLLMENT_COLUMNS"
      :rows="enrollmentRows"
      :row-key="ROW_KEY"
      :empty-text="EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template #cell-plan="{ row }"><span class="font-semibold">{{ row.plan }}</span></template>
      <template #cell-status="{ row }"><span :class="[CHIP_CLASS, row.status.colorClass]">{{ row.status.label }}</span></template>
      <template #actions="{ row }">
        <div v-if="!isReadOnly" class="flex justify-end gap-2">
          <button
            v-if="row.canEnd"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`End the ${row.plan} enrollment`"
            @click="endingEnrollment = row.record"
          >
            <CalendarX :size="16" aria-hidden="true" />
            End
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :aria-label="`Delete the ${row.plan} enrollment`"
            @click="deletingEnrollment = row.record"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </template>
    </DataTable>

    <BenefitEnrollModalView
      :employee-id="employeeId"
      :is-open="isEnrollOpen"
      @close="isEnrollOpen = false"
      @saved="handleEnrolled"
      @stale="reloadStalePage"
    />
    <BenefitEnrollmentEndModalView
      :enrollment="endingEnrollment"
      @close="endingEnrollment = null"
      @saved="handleEnded"
      @stale="reloadStalePage"
    />
    <ConfirmDialog
      :is-open="deletingEnrollment !== null"
      :title="DELETE_TITLE"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>
