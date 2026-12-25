<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Pencil, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import CycleReviewsPanelView from '@/views/CycleReviewsPanelView.vue'
import ReviewCycleFormModalView from '@/views/ReviewCycleFormModalView.vue'
import { REVIEW_CYCLES_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { closeReviewCycle, deleteReviewCycle, fetchReviewCycle, openReviewCycle } from '@/services/performanceService.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  PROGRESS_COLUMNS,
  buildCycleConfirmMessage,
  buildCycleInfoItems,
  buildProgressDepartmentOptions,
  buildProgressRows,
  getCycleStatusChip,
} from '@/utils/reviewCycleDisplay.js'

const HTTP_NOT_FOUND = 404
const STATUS_DRAFT = 'draft'
const STATUS_OPEN = 'open'
const ACTION_OPEN = 'open'
const ACTION_CLOSE = 'close'
const ACTION_DELETE = 'delete'
const ROW_KEY = 'key'
const BACK_LABEL = 'Back to review cycles'
const PROGRESS_EMPTY_TEXT = 'No reviews have been created yet.'
const LOAD_FAILED_MESSAGE = 'Could not load the review cycle.'
const ACTION_TITLES = Object.freeze({ open: 'Open cycle', close: 'Close cycle', delete: 'Delete cycle' })
const ACTION_LABELS = Object.freeze({ open: 'Open cycle', close: 'Close cycle', delete: 'Delete' })
const ACTION_FAILED_MESSAGES = Object.freeze({
  open: 'Could not open the cycle.',
  close: 'Could not close the cycle.',
  delete: 'Could not delete the cycle.',
})
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const cycle = ref(null)
const progress = ref([])
const isLoading = ref(false)
const isBusy = ref(false)
const isEditOpen = ref(false)
const pendingAction = ref(null)
const reloadKey = ref(0)
let loadRequestId = 0

const cycleId = computed(() => Number(route.params.cycleId))
const statusChip = computed(() => getCycleStatusChip(cycle.value?.status))
const infoItems = computed(() => (cycle.value ? buildCycleInfoItems(cycle.value) : []))
const progressRows = computed(() => buildProgressRows(progress.value))
const departmentOptions = computed(() => buildProgressDepartmentOptions(progress.value))
const isDraft = computed(() => cycle.value?.status === STATUS_DRAFT)
const isOpen = computed(() => cycle.value?.status === STATUS_OPEN)
const isConfirmOpen = computed(() => pendingAction.value !== null)
const confirmMessage = computed(() => buildCycleConfirmMessage(cycle.value, pendingAction.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function toastStateRefusal(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) return toast.error(routedError.message || fallbackMessage)
  toastRequestError(error, fallbackMessage)
}

async function loadCycle() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const cycleResponse = await fetchReviewCycle(cycleId.value)
    if (requestId !== loadRequestId) return
    cycle.value = cycleResponse?.review_cycle ?? null
    progress.value = cycleResponse?.progress ?? []
    reloadKey.value += 1
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace({ name: REVIEW_CYCLES_ROUTE_NAME })
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

async function runCycleAction(cycleAction) {
  if (cycleAction === ACTION_OPEN) {
    const openResponse = await openReviewCycle(cycleId.value)
    toast.success(`Cycle opened. ${openResponse?.generated_count ?? 0} reviews created.`)
    return
  }
  if (cycleAction === ACTION_CLOSE) {
    await closeReviewCycle(cycleId.value)
    toast.success('Cycle closed.')
    return
  }
  await deleteReviewCycle(cycleId.value)
  toast.success('Cycle deleted.')
  router.push({ name: REVIEW_CYCLES_ROUTE_NAME })
}

async function confirmAction() {
  const cycleAction = pendingAction.value
  if (isBusy.value || cycleAction === null) return
  isBusy.value = true
  try {
    await runCycleAction(cycleAction)
  } catch (error) {
    toastStateRefusal(error, ACTION_FAILED_MESSAGES[cycleAction])
  } finally {
    isBusy.value = false
    pendingAction.value = null
    if (cycleAction !== ACTION_DELETE) loadCycle()
  }
}

function cancelAction() {
  if (isBusy.value) return
  pendingAction.value = null
}

function handleEdited() {
  isEditOpen.value = false
  loadCycle()
}

watch(cycleId, () => {
  cycle.value = null
  progress.value = []
  loadCycle()
})

onMounted(loadCycle)
</script>

<template>
  <SkeletonRegion v-if="isLoading && !cycle" class="space-y-4">
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="7" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>
  <template v-if="cycle">
    <div class="space-y-4">
      <RouterLink :to="{ name: REVIEW_CYCLES_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>
      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
            {{ cycle.name }}
            <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          </h2>
          <div class="flex flex-wrap items-center gap-2">
            <button v-if="isDraft" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="isEditOpen = true">
              <Pencil :size="16" aria-hidden="true" />
              Edit
            </button>
            <button v-if="isDraft" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isBusy" @click="pendingAction = ACTION_DELETE">
              <Trash2 :size="16" aria-hidden="true" />
              Delete
            </button>
            <button v-if="isDraft" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="pendingAction = ACTION_OPEN">
              Open cycle
            </button>
            <button v-if="isOpen" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="pendingAction = ACTION_CLOSE">
              Close cycle
            </button>
          </div>
        </div>
        <div class="px-4 py-4">
          <HrEmployeeDetailFields :rows="infoItems" />
        </div>
      </section>
      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">Progress by department</h2>
        </div>
        <DataTable :columns="PROGRESS_COLUMNS" :rows="progressRows" :row-key="ROW_KEY" :empty-text="PROGRESS_EMPTY_TEXT" :is-loading="isLoading">
          <template #cell-total="{ value }"><span class="tabular-nums">{{ value }}</span></template>
          <template #cell-done="{ value }"><span class="font-semibold tabular-nums">{{ value }}</span></template>
        </DataTable>
      </section>
      <CycleReviewsPanelView :key="reloadKey" :cycle-id="cycle.id" :department-options="departmentOptions" />
    </div>
    <ReviewCycleFormModalView :is-open="isEditOpen" :cycle="cycle" @close="isEditOpen = false" @saved="handleEdited" @stale="loadCycle" />
    <ConfirmDialog
      :is-open="isConfirmOpen"
      :title="ACTION_TITLES[pendingAction] ?? ''"
      :message="confirmMessage"
      :confirm-label="ACTION_LABELS[pendingAction] ?? 'Confirm'"
      :is-destructive="pendingAction === ACTION_DELETE"
      :is-loading="isBusy"
      @confirm="confirmAction"
      @cancel="cancelAction"
    />
  </template>
</template>
