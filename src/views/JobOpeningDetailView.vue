<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Pencil, Trash2 } from '@lucide/vue'
import ApplicationCard from '@/components/ApplicationCard.vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import PipelineColumn from '@/components/PipelineColumn.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import ApplicationMoveModalView from '@/views/ApplicationMoveModalView.vue'
import HireModalView from '@/views/HireModalView.vue'
import JobOpeningFormModalView from '@/views/JobOpeningFormModalView.vue'
import { JOB_OPENINGS_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  changeJobOpeningStatus,
  deleteJobOpening,
  fetchJobOpening,
  fetchOpeningApplications,
} from '@/services/recruitmentService.js'
import { routeValidationError, NO_ERROR_KEYS } from '@/utils/disbursementErrorRouting.js'
import { buildBoardColumns, canHireApplication, listMoveTargets } from '@/utils/applicationStageDisplay.js'
import {
  buildOpeningInfoItems,
  canDeleteOpening,
  formatOpeningTitle,
  getOpeningStatusChip,
  listOpeningStatusActions,
} from '@/utils/jobOpeningDisplay.js'

const HTTP_NOT_FOUND = 404
const STATUS_CLOSED = 'closed'
const BACK_LABEL = 'Back to openings'
const CLOSE_TITLE = 'Close opening'
const DELETE_TITLE = 'Delete opening'

const LOAD_FAILED_MESSAGE = 'Could not load the job opening.'
const STATUS_FAILED_MESSAGE = 'Could not change the status.'
const DELETE_SUCCESS_MESSAGE = 'Job opening deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the job opening.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const opening = ref(null)
const applications = ref([])
const isLoading = ref(false)
const isBusy = ref(false)
const isEditOpen = ref(false)
const isCloseOpen = ref(false)
const isDeleteOpen = ref(false)
const movingApplication = ref(null)
const hiringApplication = ref(null)
let loadRequestId = 0

const openingId = computed(() => Number(route.params.openingId))
const statusChip = computed(() => getOpeningStatusChip(opening.value?.status))
const statusActions = computed(() => listOpeningStatusActions(opening.value?.status))
const infoItems = computed(() => (opening.value ? buildOpeningInfoItems(opening.value) : []))
const boardColumns = computed(() => buildBoardColumns(applications.value, opening.value))
const openingTitle = computed(() => (opening.value ? formatOpeningTitle(opening.value) : ''))
const closeMessage = computed(() => `Close ${openingTitle.value}? It stops accepting applications.`)
const deleteMessage = computed(() => `Delete ${openingTitle.value}? This cannot be undone.`)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadBoard() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const [openingResponse, applicationResponse] = await Promise.all([
      fetchJobOpening(openingId.value),
      fetchOpeningApplications(openingId.value),
    ])
    if (requestId !== loadRequestId) return
    opening.value = openingResponse?.job_opening ?? null
    applications.value = applicationResponse?.applications ?? []
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace({ name: JOB_OPENINGS_ROUTE_NAME })
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function toastStateRefusal(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) return toast.error(routedError.message || fallbackMessage)
  toastRequestError(error, fallbackMessage)
}

async function changeStatus(nextStatus) {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await changeJobOpeningStatus(openingId.value, nextStatus)
    toast.success(`Status changed to ${getOpeningStatusChip(nextStatus).label}.`)
  } catch (error) {
    toastStateRefusal(error, STATUS_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
    isCloseOpen.value = false
    loadBoard()
  }
}

function requestStatusChange(nextStatus) {
  if (nextStatus === STATUS_CLOSED) {
    isCloseOpen.value = true
    return
  }
  changeStatus(nextStatus)
}

async function confirmDelete() {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await deleteJobOpening(openingId.value)
    toast.success(DELETE_SUCCESS_MESSAGE)
    router.push({ name: JOB_OPENINGS_ROUTE_NAME })
  } catch (error) {
    toastStateRefusal(error, DELETE_FAILED_MESSAGE)
    isDeleteOpen.value = false
    loadBoard()
  } finally {
    isBusy.value = false
  }
}

function handleEdited() {
  isEditOpen.value = false
  loadBoard()
}

function handleMoved() {
  movingApplication.value = null
  loadBoard()
}

function handleStale() {
  loadBoard()
}

watch(openingId, () => {
  opening.value = null
  applications.value = []
  loadBoard()
})
onMounted(loadBoard)
</script>

<template>
  <SkeletonRegion v-if="isLoading && !opening" class="space-y-4">
    <SkeletonPanel has-chip :action-count="3">
      <SkeletonFieldList :field-count="6" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>

  <template v-if="opening">
    <div class="space-y-4">
      <RouterLink :to="{ name: JOB_OPENINGS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
            {{ openingTitle }}
            <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          </h2>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="isEditOpen = true">
              <Pencil :size="16" aria-hidden="true" />
              Edit
            </button>
            <button
              v-for="statusAction in statusActions"
              :key="statusAction.status"
              type="button"
              :class="SECONDARY_BUTTON_CLASS"
              :disabled="isBusy"
              @click="requestStatusChange(statusAction.status)"
            >
              {{ statusAction.label }}
            </button>
            <button
              v-if="canDeleteOpening(opening)"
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
        <div class="px-4 py-4">
          <HrEmployeeDetailFields :rows="infoItems" />
        </div>
      </section>

      <section class="rounded-lg border border-line bg-surface" aria-label="Pipeline board">
        <div class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">Pipeline</h2>
        </div>
        <div class="flex gap-3 overflow-x-auto p-3">
          <PipelineColumn v-for="column in boardColumns" :key="column.key" :label="column.label" :count="column.applications.length">
            <ApplicationCard
              v-for="application in column.applications"
              :key="application.id"
              :application="application"
              :move-target-count="listMoveTargets(application).length"
              :can-hire="canHireApplication(application)"
              :is-busy="isBusy"
              @move="movingApplication = application"
              @hire="hiringApplication = application"
            />
          </PipelineColumn>
        </div>
      </section>
    </div>

    <JobOpeningFormModalView :is-open="isEditOpen" :opening="opening" @close="isEditOpen = false" @saved="handleEdited" />
    <ApplicationMoveModalView
      :application="movingApplication"
      @close="movingApplication = null"
      @moved="handleMoved"
      @stale="handleStale"
    />
    <HireModalView
      :application="hiringApplication"
      :opening="opening"
      @close="hiringApplication = null"
      @stale="handleStale"
    />

    <ConfirmDialog
      :is-open="isCloseOpen"
      :title="CLOSE_TITLE"
      :message="closeMessage"
      confirm-label="Close opening"
      is-destructive
      :is-loading="isBusy"
      @confirm="changeStatus(STATUS_CLOSED)"
      @cancel="isCloseOpen = false"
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
