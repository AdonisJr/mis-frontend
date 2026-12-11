<script setup>
import { onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeAuditLogList from '@/components/EmployeeAuditLogList.vue'
import EmployeeRateHistoryList from '@/components/EmployeeRateHistoryList.vue'
import TablePagination from '@/components/TablePagination.vue'
import { fetchRateChanges } from '@/services/employeeRateService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchEmployeeAuditLogs } from '@/services/hrEmployeeService.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const RATES_FAILED_MESSAGE = 'Could not load the rate history.'
const AUDIT_FAILED_MESSAGE = 'Could not load the audit trail.'
const LOADING_TEXT = 'Loading…'

const props = defineProps({
  employeeId: { type: Number, required: true },
})

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const rateChanges = ref([])
const auditLogs = ref([])
const pageMeta = ref(createEmptyPageMeta())
const auditPage = ref(FIRST_PAGE)
const isRatesLoading = ref(false)
const isAuditLoading = ref(false)
let ratesRequestId = 0
let auditRequestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRateChanges() {
  const requestId = ++ratesRequestId
  isRatesLoading.value = true
  try {
    const rateResponse = await fetchRateChanges(props.employeeId)
    if (requestId !== ratesRequestId) return
    rateChanges.value = rateResponse?.rate_changes ?? []
  } catch (error) {
    if (requestId !== ratesRequestId) return
    toastRequestError(error, RATES_FAILED_MESSAGE)
  } finally {
    if (requestId === ratesRequestId) isRatesLoading.value = false
  }
}

async function loadAuditLogs() {
  const requestId = ++auditRequestId
  isAuditLoading.value = true
  try {
    const auditResponse = await fetchEmployeeAuditLogs(props.employeeId, { page: auditPage.value })
    if (requestId !== auditRequestId) return
    if (isPageBeyondLast(auditResponse?.meta)) {
      auditPage.value = auditResponse.meta.last_page
      loadAuditLogs()
      return
    }
    auditLogs.value = auditResponse?.audit_logs ?? []
    pageMeta.value = auditResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== auditRequestId) return
    toastRequestError(error, AUDIT_FAILED_MESSAGE)
  } finally {
    if (requestId === auditRequestId) isAuditLoading.value = false
  }
}

function changeAuditPage(nextPage) {
  auditPage.value = applyPageChange({ page: auditPage.value }, nextPage).page
  loadAuditLogs()
}

function loadHistory() {
  auditPage.value = FIRST_PAGE
  loadRateChanges()
  loadAuditLogs()
}

watch(() => props.employeeId, loadHistory)
onMounted(loadHistory)
</script>

<template>
  <div class="space-y-6 px-4 py-4">
    <section class="space-y-2">
      <h2 class="text-sm font-bold text-ink">Rate history</h2>
      <p v-if="isRatesLoading && rateChanges.length === 0" class="text-sm text-ink-muted">{{ LOADING_TEXT }}</p>
      <EmployeeRateHistoryList v-else :rate-changes="rateChanges" />
    </section>
    <section class="space-y-2">
      <h2 class="text-sm font-bold text-ink">Audit trail</h2>
      <p v-if="isAuditLoading && auditLogs.length === 0" class="text-sm text-ink-muted">{{ LOADING_TEXT }}</p>
      <EmployeeAuditLogList v-else :audit-logs="auditLogs" />
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isAuditLoading"
        @change-page="changeAuditPage"
      />
    </section>
  </div>
</template>
