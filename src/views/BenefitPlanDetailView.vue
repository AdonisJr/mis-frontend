<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Pencil, Plus, Power, PowerOff, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import BenefitPlanEnrollmentsPanelView from '@/views/BenefitPlanEnrollmentsPanelView.vue'
import BenefitPlanFormModalView from '@/views/BenefitPlanFormModalView.vue'
import BenefitRateModalView from '@/views/BenefitRateModalView.vue'
import {
  BENEFIT_COVERAGE_GAPS_ROUTE_NAME,
  BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME,
  BENEFIT_PLANS_ROUTE_NAME,
} from '@/routeNames.js'
import {
  deactivateBenefitPlan,
  deleteBenefitPlan,
  fetchBenefitPlan,
  reactivateBenefitPlan,
} from '@/services/benefitPlanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  RATE_COLUMNS,
  buildPlanConfirmMessage,
  buildPlanInfoRows,
  buildRateRows,
  formatPlanLabel,
  getPlanStateChip,
} from '@/utils/benefitPlanDisplay.js'

const ROW_KEY = 'id'
const HTTP_NOT_FOUND = 404
const RATES_TITLE = 'Rates'
const ADD_RATE_LABEL = 'Add rate'
const NO_RATES_TEXT = 'No rates yet.'
const DEACTIVATE_ACTION = 'deactivate'
const DELETE_ACTION = 'delete'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the plan.'
const UPDATE_SUCCESS_MESSAGE = 'Plan updated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Plan reactivated.'
const REACTIVATE_FAILED_MESSAGE = 'Could not reactivate the plan.'
const PLAN_ACTIONS = Object.freeze({
  [DEACTIVATE_ACTION]: {
    title: 'Deactivate plan',
    confirmLabel: 'Deactivate',
    run: deactivateBenefitPlan,
    successMessage: 'Plan deactivated.',
    failedMessage: 'Could not deactivate the plan.',
  },
  [DELETE_ACTION]: {
    title: 'Delete plan',
    confirmLabel: 'Delete',
    run: deleteBenefitPlan,
    successMessage: 'Plan deleted.',
    failedMessage: 'Could not delete the plan.',
  },
})

const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const plan = ref(null)
const isLoading = ref(false)
const reloadKey = ref(0)
const isEditOpen = ref(false)
const ratePlan = ref(null)
const pendingAction = ref(null)
const isBusy = ref(false)
let planRequestId = 0

const planId = computed(() => Number(route.params.planId))
const stateChip = computed(() => getPlanStateChip(plan.value))
const infoRows = computed(() => (plan.value ? buildPlanInfoRows(plan.value) : []))
const rateRows = computed(() => buildRateRows(plan.value))
const reportQuery = computed(() => ({ benefit_plan_id: String(plan.value?.id) }))
const actionDetails = computed(() => PLAN_ACTIONS[pendingAction.value] ?? PLAN_ACTIONS[DELETE_ACTION])
const confirmMessage = computed(() => buildPlanConfirmMessage(plan.value, pendingAction.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPlan() {
  const requestId = ++planRequestId
  isLoading.value = true
  try {
    const planResponse = await fetchBenefitPlan(planId.value)
    if (requestId !== planRequestId) return
    plan.value = planResponse?.benefit_plan ?? null
  } catch (error) {
    if (requestId !== planRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace({ name: BENEFIT_PLANS_ROUTE_NAME })
  } finally {
    if (requestId === planRequestId) isLoading.value = false
  }
}

// a saved plan replaces the page state, so a slower earlier load must not overwrite it
function replacePlan(savedPlan) {
  if (!savedPlan) return loadPlan()
  planRequestId += 1
  isLoading.value = false
  plan.value = savedPlan
}

function handleEdited(savedPlan) {
  toast.success(UPDATE_SUCCESS_MESSAGE)
  isEditOpen.value = false
  replacePlan(savedPlan)
}

function handleRateSaved(savedPlan) {
  ratePlan.value = null
  replacePlan(savedPlan)
  reloadKey.value += 1
}

function cancelAction() {
  if (isBusy.value) return
  pendingAction.value = null
}

async function confirmAction() {
  if (isBusy.value || !pendingAction.value) return
  const action = pendingAction.value
  const { run, successMessage, failedMessage } = actionDetails.value
  isBusy.value = true
  try {
    const actionResponse = await run(plan.value.id)
    toast.success(successMessage)
    if (action === DELETE_ACTION) return router.replace({ name: BENEFIT_PLANS_ROUTE_NAME })
    replacePlan(actionResponse?.benefit_plan)
  } catch (error) {
    toastRequestError(error, failedMessage)
    loadPlan()
  } finally {
    isBusy.value = false
    pendingAction.value = null
  }
}

async function reactivatePlan() {
  if (isBusy.value) return
  isBusy.value = true
  try {
    const planResponse = await reactivateBenefitPlan(plan.value.id)
    toast.success(REACTIVATE_SUCCESS_MESSAGE)
    replacePlan(planResponse?.benefit_plan)
  } catch (error) {
    toastRequestError(error, REACTIVATE_FAILED_MESSAGE)
    loadPlan()
  } finally {
    isBusy.value = false
  }
}

onMounted(loadPlan)
</script>

<template>
  <SkeletonPanel v-if="isLoading && !plan" has-chip :action-count="3" />
  <div v-else-if="plan" class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-sm font-bold text-ink">{{ formatPlanLabel(plan) }}</h2>
          <span :class="[CHIP_CLASS, stateChip.colorClass]">{{ stateChip.label }}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isEditOpen = true">
            <Pencil :size="16" aria-hidden="true" />
            Edit
          </button>
          <button
            v-if="plan.is_active"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :disabled="isBusy"
            @click="pendingAction = DEACTIVATE_ACTION"
          >
            <PowerOff :size="16" aria-hidden="true" />
            Deactivate
          </button>
          <button v-else type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isBusy" @click="reactivatePlan">
            <Power :size="16" aria-hidden="true" />
            Reactivate
          </button>
          <button
            v-if="!(plan.active_enrollment_count > 0)"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :disabled="isBusy"
            @click="pendingAction = DELETE_ACTION"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
      <div class="space-y-4 px-4 py-4">
        <HrEmployeeDetailFields :rows="infoRows" />
        <div class="flex flex-wrap gap-4">
          <RouterLink :to="{ name: BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME, query: reportQuery }" :class="LINK_CLASS">
            Enrollment list
          </RouterLink>
          <RouterLink :to="{ name: BENEFIT_COVERAGE_GAPS_ROUTE_NAME, query: reportQuery }" :class="LINK_CLASS">
            Eligible without coverage
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="rounded-lg border border-line bg-surface">
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ RATES_TITLE }}</h2>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="ratePlan = plan">
          <Plus :size="16" aria-hidden="true" />
          {{ ADD_RATE_LABEL }}
        </button>
      </div>
      <DataTable :columns="RATE_COLUMNS" :rows="rateRows" :row-key="ROW_KEY" :empty-text="NO_RATES_TEXT">
        <template #cell-state="{ row }">
          <span v-if="row.state" :class="[CHIP_CLASS, row.state.colorClass]">{{ row.state.label }}</span>
        </template>
      </DataTable>
    </section>

    <BenefitPlanEnrollmentsPanelView :key="reloadKey" :plan-id="plan.id" @changed="loadPlan" />
  </div>

  <BenefitPlanFormModalView :is-open="isEditOpen" :plan="plan" @close="isEditOpen = false" @saved="handleEdited" @stale="loadPlan" />
  <BenefitRateModalView :plan="ratePlan" @close="ratePlan = null" @saved="handleRateSaved" @stale="loadPlan" />

  <ConfirmDialog
    :is-open="pendingAction !== null"
    :title="actionDetails.title"
    :message="confirmMessage"
    :confirm-label="actionDetails.confirmLabel"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmAction"
    @cancel="cancelAction"
  />
</template>
