<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Download, Eye, Pencil, Plus, Trash2 } from '@lucide/vue'
import ApplicationStageChip from '@/components/ApplicationStageChip.vue'
import ApplicationStageHistoryList from '@/components/ApplicationStageHistoryList.vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import ApplicantFormModalView from '@/views/ApplicantFormModalView.vue'
import ApplicationCreateModalView from '@/views/ApplicationCreateModalView.vue'
import ApplicationInterviewsPanelView from '@/views/ApplicationInterviewsPanelView.vue'
import { APPLICANTS_ROUTE_NAME, EMPLOYEE_DETAIL_ROUTE_NAME, JOB_OPENING_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deleteApplicant,
  fetchApplicant,
  fetchApplicantApplications,
  fetchApplicantResume,
} from '@/services/recruitmentService.js'
import {
  PURGED_CHIP,
  buildApplicantDeleteMessage,
  buildApplicantInfoItems,
  formatApplicantName,
  formatResumeText,
  isPurgedApplicant,
} from '@/utils/applicantDisplay.js'
import { buildStageEventRows, isTerminalStage } from '@/utils/applicationStageDisplay.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { downloadBlobFile } from '@/utils/csvExport.js'
import { formatOpeningTitle } from '@/utils/jobOpeningDisplay.js'
import { FILE_OPEN_NAVIGATE, FILE_URL_REVOKE_DELAY_MS, planFileOpen } from '@/utils/requirementFileView.js'

const HTTP_NOT_FOUND = 404
const BLANK_PAGE = ''
const VIEWER_TARGET = '_blank'
const BACK_LABEL = 'Back to applicants'
const DELETE_TITLE = 'Delete applicant'

const LOAD_FAILED_MESSAGE = 'Could not load the applicant.'
const DELETE_SUCCESS_MESSAGE = 'Applicant deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the applicant.'
const RESUME_FAILED_MESSAGE = 'Could not open the resume.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const applicant = ref(null)
const applications = ref([])
const isLoading = ref(false)
const isBusy = ref(false)
const isEditOpen = ref(false)
const isApplyOpen = ref(false)
const isDeleteOpen = ref(false)
const selectedApplicationId = ref(null)
let loadRequestId = 0
let revokeTimer = null

const applicantId = computed(() => Number(route.params.applicantId))
const isPurged = computed(() => isPurgedApplicant(applicant.value))
const applicantName = computed(() => (applicant.value ? formatApplicantName(applicant.value) : ''))
const infoItems = computed(() => (applicant.value && !isPurged.value ? buildApplicantInfoItems(applicant.value) : []))
const resumeText = computed(() => (isPurged.value ? '' : formatResumeText(applicant.value)))
const appliedOpeningIds = computed(() => applications.value.map((application) => application.job_opening.id))
const canDelete = computed(() => !isPurged.value && applications.value.length === 0)
const selectedApplication = computed(() => applications.value.find((application) => application.id === selectedApplicationId.value) ?? null)
const deleteMessage = computed(() => buildApplicantDeleteMessage(applicant.value))
const applicationRows = computed(() =>
  applications.value.map((application) => ({
    application,
    title: formatOpeningTitle(application.job_opening),
    eventRows: buildStageEventRows(application.stage_events),
    isReadOnly: isTerminalStage(application.stage) || isPurged.value,
  })),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadApplicant() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const [applicantResponse, applicationResponse] = await Promise.all([
      fetchApplicant(applicantId.value),
      fetchApplicantApplications(applicantId.value),
    ])
    if (requestId !== loadRequestId) return
    applicant.value = applicantResponse?.applicant ?? null
    applications.value = applicationResponse?.applications ?? []
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace({ name: APPLICANTS_ROUTE_NAME })
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function toggleInterviews(applicationId) {
  selectedApplicationId.value = selectedApplicationId.value === applicationId ? null : applicationId
}

function handleApplied() {
  isApplyOpen.value = false
  loadApplicant()
}

async function confirmDelete() {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await deleteApplicant(applicantId.value)
    toast.success(DELETE_SUCCESS_MESSAGE)
    router.push({ name: APPLICANTS_ROUTE_NAME })
  } catch (error) {
    const routedError = routeValidationError(error, NO_ERROR_KEYS)
    if (routedError.shouldReload) toast.error(routedError.message || DELETE_FAILED_MESSAGE)
    else toastRequestError(error, DELETE_FAILED_MESSAGE)
    isDeleteOpen.value = false
    loadApplicant()
  } finally {
    isBusy.value = false
  }
}

function showResumeBlob(viewerTab, resumeBlob) {
  const objectUrl = URL.createObjectURL(resumeBlob)
  revokeTimer = setTimeout(() => URL.revokeObjectURL(objectUrl), FILE_URL_REVOKE_DELAY_MS)
  const viewerOpened = viewerTab !== null && !viewerTab.closed
  if (planFileOpen({ viewerOpened }) === FILE_OPEN_NAVIGATE) {
    viewerTab.location.href = objectUrl
    return
  }
  downloadBlobFile(applicant.value.file_name, resumeBlob)
}

async function viewResume() {
  if (isBusy.value) return
  // the tab opens inside the click, before any await, so the popup blocker allows it
  const viewerTab = window.open(BLANK_PAGE, VIEWER_TARGET)
  isBusy.value = true
  try {
    showResumeBlob(viewerTab, await fetchApplicantResume(applicantId.value))
  } catch {
    viewerTab?.close()
    toast.error(RESUME_FAILED_MESSAGE)
    loadApplicant()
  } finally {
    isBusy.value = false
  }
}

async function downloadResume() {
  if (isBusy.value) return
  isBusy.value = true
  try {
    downloadBlobFile(applicant.value.file_name, await fetchApplicantResume(applicantId.value))
  } catch {
    toast.error(RESUME_FAILED_MESSAGE)
    loadApplicant()
  } finally {
    isBusy.value = false
  }
}

watch(applicantId, () => {
  applicant.value = null
  applications.value = []
  selectedApplicationId.value = null
  loadApplicant()
})
onMounted(loadApplicant)
onBeforeUnmount(() => clearTimeout(revokeTimer))
</script>

<template>
  <SkeletonRegion v-if="isLoading && !applicant" class="space-y-4">
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="5" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>

  <template v-if="applicant">
    <div class="space-y-4">
      <RouterLink :to="{ name: APPLICANTS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
            {{ applicantName }}
            <span v-if="isPurged" :class="[CHIP_CLASS, PURGED_CHIP.colorClass]">{{ PURGED_CHIP.label }}</span>
          </h2>
          <div v-if="!isPurged" class="flex flex-wrap items-center gap-2">
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="isEditOpen = true">
              <Pencil :size="16" aria-hidden="true" />
              Edit
            </button>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="isApplyOpen = true">
              <Plus :size="16" aria-hidden="true" />
              Apply to opening
            </button>
            <button
              v-if="canDelete"
              type="button"
              :class="SECONDARY_BUTTON_CLASS"
              class="text-danger"
              :disabled="isBusy"
              @click="isDeleteOpen = true"
            >
              <Trash2 :size="16" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>
        <div v-if="!isPurged" class="space-y-4 px-4 py-4">
          <HrEmployeeDetailFields :rows="infoItems" />
          <div v-if="resumeText !== ''" class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Resume</span>
            <span class="text-sm text-ink">{{ resumeText }}</span>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="viewResume">
              <Eye :size="16" aria-hidden="true" />
              View
            </button>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="downloadResume">
              <Download :size="16" aria-hidden="true" />
              Download
            </button>
          </div>
        </div>
      </section>

      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">Applications</h2>
        </div>
        <p v-if="applicationRows.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">No applications yet.</p>
        <div v-for="applicationRow in applicationRows" :key="applicationRow.application.id" class="space-y-3 border-b border-line px-4 py-4 last:border-b-0">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <RouterLink
                :to="{ name: JOB_OPENING_DETAIL_ROUTE_NAME, params: { openingId: String(applicationRow.application.job_opening.id) } }"
                :class="LINK_CLASS"
              >
                {{ applicationRow.title }}
              </RouterLink>
              <ApplicationStageChip :stage="applicationRow.application.stage" />
              <RouterLink
                v-if="applicationRow.application.hired_employee"
                :to="{ name: EMPLOYEE_DETAIL_ROUTE_NAME, params: { employeeId: String(applicationRow.application.hired_employee.id) } }"
                :class="LINK_CLASS"
                class="font-mono text-xs"
              >
                {{ applicationRow.application.hired_employee.employee_no }}
              </RouterLink>
            </div>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="toggleInterviews(applicationRow.application.id)">
              Interviews
            </button>
          </div>
          <ApplicationStageHistoryList :event-rows="applicationRow.eventRows" />
        </div>
      </section>

      <ApplicationInterviewsPanelView
        v-if="selectedApplication"
        :key="selectedApplicationId"
        :application-id="selectedApplication.id"
        :is-read-only="isTerminalStage(selectedApplication.stage) || isPurged"
      />
    </div>

    <ApplicantFormModalView
      :is-open="isEditOpen"
      :applicant="applicant"
      @close="isEditOpen = false"
      @saved="loadApplicant"
      @stale="loadApplicant"
    />
    <ApplicationCreateModalView
      :is-open="isApplyOpen"
      :applicant-id="applicantId"
      :applied-opening-ids="appliedOpeningIds"
      @close="isApplyOpen = false"
      @saved="handleApplied"
    />
    <ConfirmDialog
      :is-open="isDeleteOpen"
      :title="DELETE_TITLE"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isBusy"
      @confirm="confirmDelete"
      @cancel="isDeleteOpen = false"
    />
  </template>
</template>
