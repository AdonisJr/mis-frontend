<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { HandCoins } from '@lucide/vue'
import FinalPayDueChip from '@/components/FinalPayDueChip.vue'
import FinalPaySummaryPanel from '@/components/FinalPaySummaryPanel.vue'
import { EMPLOYEE_DETAIL_ROUTE_NAME, FINAL_PAYS_ROUTE_NAME, PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchFinalPay } from '@/services/yearEndPayrollService.js'
import YearEndRunModalView from '@/views/YearEndRunModalView.vue'
import {
  LOAN_CLEARANCE_NOTE,
  buildFinalPayInfoItems,
  buildFinalPaySections,
  canCreateFinalPayRun,
} from '@/utils/finalPayDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { RUN_PURPOSE_FINAL_PAY } from '@/utils/payrollRunDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const BACK_LABEL = 'Back to final pay'
const CREATE_LABEL = 'Create final pay run'
const OPEN_RUN_LABEL = 'Open payroll run'
const ADJUSTMENTS_NOTE = "Add other earnings or clearance deductions on the run's Adjustments after it is created."
const SUMMARY_TITLE = 'Final pay summary'
const LOADING_TEXT = 'Loading…'
const LOAD_FAILED_MESSAGE = 'Could not load the final pay summary.'
const NOT_FOUND_MESSAGE = 'This employee does not exist.'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const finalPay = ref(null)
const isLoading = ref(false)
const isRunOpen = ref(false)
let summaryRequestId = 0

const employeeId = computed(() => toRecordId(route.params.employeeId))
const infoItems = computed(() => buildFinalPayInfoItems(finalPay.value))
const sections = computed(() => buildFinalPaySections(finalPay.value))
const employeeName = computed(() => formatEmployeeName(finalPay.value?.employee))
const canCreateRun = computed(() => canCreateFinalPayRun(finalPay.value))
const finalPayRunId = computed(() => finalPay.value?.final_pay_run?.id ?? null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function leaveForRefusal(error) {
  const status = error.response?.status
  if (status === HTTP_NOT_FOUND) {
    toast.error(NOT_FOUND_MESSAGE)
    router.replace({ name: FINAL_PAYS_ROUTE_NAME })
    return true
  }
  if (status !== HTTP_UNPROCESSABLE_ENTITY) return false
  toast.error(error.response?.data?.message ?? LOAD_FAILED_MESSAGE)
  router.replace({ name: EMPLOYEE_DETAIL_ROUTE_NAME, params: { employeeId: String(employeeId.value) } })
  return true
}

async function loadFinalPay() {
  const requestId = ++summaryRequestId
  finalPay.value = null
  if (employeeId.value === null) {
    router.replace({ name: FINAL_PAYS_ROUTE_NAME })
    return
  }
  isLoading.value = true
  try {
    const summaryResponse = await fetchFinalPay(employeeId.value)
    if (requestId !== summaryRequestId) return
    finalPay.value = summaryResponse?.final_pay ?? null
  } catch (error) {
    if (requestId !== summaryRequestId) return
    if (!leaveForRefusal(error)) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === summaryRequestId) isLoading.value = false
  }
}

function reloadAfterRefusal() {
  isRunOpen.value = false
  loadFinalPay()
}

watch(employeeId, loadFinalPay, { immediate: true })
</script>

<template>
  <div class="space-y-4">
    <RouterLink :to="{ name: FINAL_PAYS_ROUTE_NAME }" :class="LINK_CLASS" class="inline-block">{{ BACK_LABEL }}</RouterLink>

    <section class="rounded-lg border border-line bg-surface" :aria-busy="isLoading">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div class="min-w-0">
          <p class="text-xs text-ink-muted">{{ SUMMARY_TITLE }}</p>
          <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
            {{ employeeName }}
            <FinalPayDueChip v-if="finalPay" :final-pay="finalPay" />
          </h2>
        </div>
        <div v-if="finalPay" class="flex flex-wrap items-center gap-2">
          <button v-if="canCreateRun" type="button" :class="PRIMARY_BUTTON_CLASS" @click="isRunOpen = true">
            <HandCoins :size="16" aria-hidden="true" />
            {{ CREATE_LABEL }}
          </button>
          <RouterLink
            v-else-if="finalPayRunId !== null"
            :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(finalPayRunId) } }"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
          >
            {{ OPEN_RUN_LABEL }}
          </RouterLink>
        </div>
      </div>
      <div v-if="finalPay" class="space-y-4 px-4 py-4">
        <FinalPaySummaryPanel :info-items="infoItems" :sections="sections" :loan-note="LOAN_CLEARANCE_NOTE" />
        <p class="text-xs text-ink-muted">{{ ADJUSTMENTS_NOTE }}</p>
      </div>
      <p v-else-if="isLoading" class="px-4 py-8 text-center text-sm text-ink-muted">{{ LOADING_TEXT }}</p>
    </section>

    <YearEndRunModalView
      v-if="finalPay"
      :is-open="isRunOpen"
      :purpose="RUN_PURPOSE_FINAL_PAY"
      :employee-id="employeeId"
      :separation-date="finalPay.separation_date"
      @close="isRunOpen = false"
      @reload="reloadAfterRefusal"
    />
  </div>
</template>
