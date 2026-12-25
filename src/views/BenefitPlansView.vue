<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrCatalogFilterBar from '@/components/HrCatalogFilterBar.vue'
import HrCatalogRowActions from '@/components/HrCatalogRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import BenefitPlanFormModalView from '@/views/BenefitPlanFormModalView.vue'
import {
  BENEFIT_COVERAGE_GAPS_ROUTE_NAME,
  BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME,
  BENEFIT_PREMIUM_SUMMARY_ROUTE_NAME,
} from '@/routeNames.js'
import {
  deactivateBenefitPlan,
  deleteBenefitPlan,
  fetchBenefitPlans,
  reactivateBenefitPlan,
} from '@/services/benefitPlanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  BENEFIT_PLAN_COLUMNS,
  buildPlanConfirmMessage,
  buildPlanRows,
  createPlanFilters,
  filterPlanRows,
} from '@/utils/benefitPlanDisplay.js'

const ROW_KEY = 'id'
const FILTER_ID_PREFIX = 'benefit-plans'
const SEARCH_PLACEHOLDER = 'Type a provider or plan'
const SECTION_TITLE = 'Benefit plans'
const ADD_LABEL = 'Add plan'
const EMPTY_TEXT = 'No benefit plans yet.'
const NO_MATCH_TEXT = 'No benefit plans match the search or filters.'
const DEACTIVATE_ACTION = 'deactivate'
const DELETE_ACTION = 'delete'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the benefit plans.'
const ADD_SUCCESS_MESSAGE = 'Plan added.'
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
const REPORT_LINKS = Object.freeze([
  { routeName: BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME, label: 'Enrollment list' },
  { routeName: BENEFIT_PREMIUM_SUMMARY_ROUTE_NAME, label: 'Premium summary' },
  { routeName: BENEFIT_COVERAGE_GAPS_ROUTE_NAME, label: 'Eligible without coverage' },
])

const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const plans = ref([])
const filters = ref(createPlanFilters())
const isLoading = ref(false)
const isFormOpen = ref(false)
const editingPlan = ref(null)
const pendingAction = ref(null)
const isBusy = ref(false)
let listRequestId = 0

const toast = useToast()

const planRows = computed(() => filterPlanRows(buildPlanRows(plans.value), filters.value))
const emptyText = computed(() => (plans.value.length === 0 ? EMPTY_TEXT : NO_MATCH_TEXT))
const actionDetails = computed(() => PLAN_ACTIONS[pendingAction.value?.action] ?? PLAN_ACTIONS[DELETE_ACTION])
const confirmMessage = computed(() => buildPlanConfirmMessage(pendingAction.value?.plan, pendingAction.value?.action))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPlans() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchBenefitPlans({})
    if (requestId !== listRequestId) return
    plans.value = listResponse?.benefit_plans ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
}

function openForm(plan) {
  editingPlan.value = plan
  isFormOpen.value = true
}

function handleSaved() {
  toast.success(editingPlan.value === null ? ADD_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
  isFormOpen.value = false
  loadPlans()
}

function askAction(plan, action) {
  pendingAction.value = { plan, action }
}

function cancelAction() {
  if (isBusy.value) return
  pendingAction.value = null
}

async function confirmAction() {
  if (isBusy.value || !pendingAction.value) return
  const { run, successMessage, failedMessage } = actionDetails.value
  isBusy.value = true
  try {
    await run(pendingAction.value.plan.id)
    toast.success(successMessage)
  } catch (error) {
    toastRequestError(error, failedMessage)
  } finally {
    isBusy.value = false
    pendingAction.value = null
    loadPlans()
  }
}

async function reactivatePlan(plan) {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await reactivateBenefitPlan(plan.id)
    toast.success(REACTIVATE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, REACTIVATE_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
    loadPlans()
  }
}

onMounted(loadPlans)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <div class="flex flex-wrap items-center gap-3">
        <RouterLink v-for="reportLink in REPORT_LINKS" :key="reportLink.routeName" :to="{ name: reportLink.routeName }" :class="LINK_CLASS">
          {{ reportLink.label }}
        </RouterLink>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
          <Plus :size="16" aria-hidden="true" />
          {{ ADD_LABEL }}
        </button>
      </div>
    </div>
    <HrCatalogFilterBar
      :search="filters.search"
      :status="filters.status"
      :id-prefix="FILTER_ID_PREFIX"
      :search-placeholder="SEARCH_PLACEHOLDER"
      @update:search="changeFilter('search', $event)"
      @update:status="changeFilter('status', $event)"
    />
    <DataTable :columns="BENEFIT_PLAN_COLUMNS" :rows="planRows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
      <template #cell-plan="{ row }"><RouterLink :to="row.to" :class="LINK_CLASS">{{ row.plan }}</RouterLink></template>
      <template #cell-enrollees="{ row }"><span class="tabular-nums">{{ row.enrollees }}</span></template>
      <template #cell-state="{ row }"><span :class="[CHIP_CLASS, row.state.colorClass]">{{ row.state.label }}</span></template>
      <template #actions="{ row }">
        <HrCatalogRowActions
          :record="row.actionRecord"
          :record-label="row.plan"
          @edit="openForm(row.record)"
          @deactivate="askAction(row.record, DEACTIVATE_ACTION)"
          @reactivate="reactivatePlan(row.record)"
          @delete="askAction(row.record, DELETE_ACTION)"
        />
      </template>
    </DataTable>
  </section>

  <BenefitPlanFormModalView
    :is-open="isFormOpen"
    :plan="editingPlan"
    @close="isFormOpen = false"
    @saved="handleSaved"
    @stale="loadPlans"
  />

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
