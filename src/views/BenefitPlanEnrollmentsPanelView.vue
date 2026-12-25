<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { CalendarX, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import BenefitEnrollmentEndModalView from '@/views/BenefitEnrollmentEndModalView.vue'
import { deleteBenefitEnrollment, fetchPlanEnrollments } from '@/services/benefitEnrollmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  ENROLLMENT_STATUS_OPTIONS,
  PLAN_ENROLLMENT_COLUMNS,
  buildEnrollmentDeleteMessage,
  buildPlanEnrollmentRows,
} from '@/utils/benefitEnrollmentDisplay.js'
import { isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const FIRST_PAGE = 1
const PANEL_TITLE = 'Enrollees'
const ENROLL_HINT = 'Enroll employees from their Benefits tab.'
const EMPTY_TEXT = 'No enrollees yet.'
const STATUS_ID = 'benefit-enrollees-status'
const DELETE_TITLE = 'Delete enrollment'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the enrollees.'
const DELETE_SUCCESS_MESSAGE = 'Enrollment deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the enrollment.'

const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  planId: { type: Number, required: true },
})

const emit = defineEmits(['changed'])

const enrollments = ref([])
const listMeta = ref(null)
const status = ref('')
const page = ref(FIRST_PAGE)
const isLoading = ref(false)
const endingEnrollment = ref(null)
const deletingEnrollment = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const enrollmentRows = computed(() => buildPlanEnrollmentRows(enrollments.value))
const deleteMessage = computed(() => buildEnrollmentDeleteMessage(deletingEnrollment.value))

function toastRequestError(error, fallbackMessage) {
  const responseStatus = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (responseStatus === HTTP_UNAUTHORIZED || responseStatus === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function buildListParams() {
  if (status.value === '') return { page: page.value }
  return { status: status.value, page: page.value }
}

async function loadEnrollments() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchPlanEnrollments(props.planId, buildListParams())
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) return changePage(listResponse.meta.last_page)
    enrollments.value = listResponse?.benefit_enrollments ?? []
    listMeta.value = listResponse?.meta ?? null
  } catch (error) {
    if (requestId !== listRequestId) return
    enrollments.value = []
    listMeta.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changePage(nextPage) {
  page.value = nextPage
  loadEnrollments()
}

function changeStatus(nextStatus) {
  status.value = nextStatus
  changePage(FIRST_PAGE)
}

function reloadAfterChange() {
  endingEnrollment.value = null
  loadEnrollments()
  emit('changed')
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
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingEnrollment.value = null
    reloadAfterChange()
  }
}

onMounted(loadEnrollments)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
        <p class="text-xs text-ink-muted">{{ ENROLL_HINT }}</p>
      </div>
      <div class="w-full sm:w-44">
        <label :for="STATUS_ID" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          :id="STATUS_ID"
          :value="status"
          class="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          @change="changeStatus($event.target.value)"
        >
          <option value="">All</option>
          <option v-for="option in ENROLLMENT_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
    </div>
    <DataTable :columns="PLAN_ENROLLMENT_COLUMNS" :rows="enrollmentRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-employee="{ row }">
        <RouterLink :to="row.to" :class="LINK_CLASS">{{ row.employee }}</RouterLink>
        <span class="block text-xs text-ink-muted">{{ row.employeeNo }}</span>
      </template>
      <template #cell-status="{ row }"><span :class="[CHIP_CLASS, row.status.colorClass]">{{ row.status.label }}</span></template>
      <template #actions="{ row }">
        <div class="flex justify-end gap-2">
          <button
            v-if="row.canEnd"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`End the enrollment of ${row.employee}`"
            @click="endingEnrollment = row.record"
          >
            <CalendarX :size="16" aria-hidden="true" />
            End
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :aria-label="`Delete the enrollment of ${row.employee}`"
            @click="deletingEnrollment = row.record"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </template>
    </DataTable>
    <TablePagination
      v-if="listMeta"
      :current-page="listMeta.current_page"
      :last-page="listMeta.last_page"
      :per-page="listMeta.per_page"
      :total="listMeta.total"
      :is-disabled="isLoading"
      @change-page="changePage"
    />

    <BenefitEnrollmentEndModalView
      :enrollment="endingEnrollment"
      @close="endingEnrollment = null"
      @saved="reloadAfterChange"
      @stale="reloadAfterChange"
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
  </section>
</template>
