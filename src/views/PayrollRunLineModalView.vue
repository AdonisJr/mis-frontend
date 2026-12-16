<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollLineBreakdown from '@/components/PayrollLineBreakdown.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollRunLine } from '@/services/payrollRunService.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { buildFlagChips, buildLineInfoItems, buildLineSections } from '@/utils/payrollLineDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'

const HTTP_NOT_FOUND = 404
const MODAL_TITLE = 'Payroll line'
const LOADING_TEXT = 'Loading the line…'
const CLOSE_LABEL = 'Close'
const LOAD_FAILED_MESSAGE = 'Could not load the payroll line.'
const STALE_MESSAGE = 'This line was recomputed. Open it again from the list.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  lineId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'stale'])

const toast = useToast()

const lineDetail = ref(null)
const isLoading = ref(false)
let lineRequestId = 0

const infoItems = computed(() => buildLineInfoItems(lineDetail.value))
const sections = computed(() => buildLineSections(lineDetail.value))
const flagChips = computed(() => buildFlagChips(lineDetail.value))
const netText = computed(() => formatLedgerAmount(lineDetail.value?.net_pay))
const employeeName = computed(() => formatEmployeeName(lineDetail.value?.employee))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLine() {
  const requestId = ++lineRequestId
  lineDetail.value = null
  if (props.lineId === null) return
  isLoading.value = true
  try {
    const lineResponse = await fetchPayrollRunLine(props.lineId)
    if (requestId !== lineRequestId) return
    lineDetail.value = lineResponse?.payroll_run_line ?? null
  } catch (error) {
    if (requestId !== lineRequestId) return
    if (error.response?.status === HTTP_NOT_FOUND) {
      toast.error(STALE_MESSAGE)
      emit('stale')
      return
    }
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === lineRequestId) isLoading.value = false
  }
}

watch(
  () => [props.isOpen, props.lineId],
  ([isNowOpen]) => {
    if (isNowOpen) loadLine()
  },
  { immediate: true },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="employeeName ? `${MODAL_TITLE}: ${employeeName}` : MODAL_TITLE" size="lg" @close="emit('close')">
    <p v-if="isLoading" class="text-sm text-ink-muted">{{ LOADING_TEXT }}</p>
    <PayrollLineBreakdown v-else-if="lineDetail" :info-items="infoItems" :sections="sections" :net-text="netText" :flag-chips="flagChips" />
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="emit('close')">{{ CLOSE_LABEL }}</button>
    </template>
  </Modal>
</template>
