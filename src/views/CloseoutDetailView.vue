<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import CloseoutExpectedTable from '@/components/CloseoutExpectedTable.vue'
import CloseoutOverShortSummary from '@/components/CloseoutOverShortSummary.vue'
import CloseoutReportSheet from '@/components/CloseoutReportSheet.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import CloseoutReopenModalView from '@/views/CloseoutReopenModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchCloseout, verifyCloseout } from '@/services/closeoutService.js'
import { BANK_DEPOSIT_DETAIL_ROUTE_NAME, CLOSEOUTS_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import {
  CHANGED_AFTER_CLOSE_CHIP,
  buildCloseoutDepositRows,
  buildCloseoutHistoryLines,
  buildExpectedRows,
  buildVerifyConfirmText,
  getCloseoutStatusChip,
  readCountedCents,
  readExpectedDrawerCents,
  readOverShortCents,
} from '@/utils/closeoutDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import SkeletonActionRow from '@/components/SkeletonActionRow.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { SKELETON_ALIGN_END, buildBlankSkeletonColumns } from '@/utils/skeletonLayout.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const NOT_FOUND_TEXT = 'This closeout does not exist.'
const SKELETON_EXPECTED_COLUMNS = buildBlankSkeletonColumns(3)
const SKELETON_DEPOSIT_COLUMNS = buildBlankSkeletonColumns(6)
const SKELETON_CELL_CLASS = 'px-4 py-2'
const SKELETON_EXPECTED_ALIGN_BY_KEY = { 'column-1': SKELETON_ALIGN_END, 'column-2': SKELETON_ALIGN_END }
const SKELETON_DEPOSIT_ALIGN_BY_KEY = {
  'column-2': SKELETON_ALIGN_END,
  'column-3': SKELETON_ALIGN_END,
  'column-4': SKELETON_ALIGN_END,
}
const BACK_LABEL = 'Back to closeouts'
const EXPECTED_TITLE = 'Expected collections'
const DEPOSITS_TITLE = 'Bank deposits'
const NO_DEPOSITS_TEXT = 'Not deposited yet.'
const CHANGED_TEXT =
  'Payments changed after this day was closed. The snapshot is shown beside the current figures; reopen to let the cashier resubmit.'
const VERIFY_TITLE = 'Verify day-end'
const VERIFY_LABEL = 'Verify'
const VERIFIED_MESSAGE = 'Closeout verified.'
const LOAD_FAILED_MESSAGE = 'Could not load the closeout.'
const VERIFY_FAILED_MESSAGE = 'Could not verify the closeout.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const HEADER_CLASS = 'px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()

const closeout = ref(null)
const isCloseoutLoading = ref(false)
const isNotFound = ref(false)
const isVerifyOpen = ref(false)
const isVerifying = ref(false)
const isReopenOpen = ref(false)
let closeoutRequestId = 0

const closeoutId = computed(() => toRecordId(route.params.closeoutId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const statusChip = computed(() => getCloseoutStatusChip(closeout.value?.status))
const expectedRows = computed(() => buildExpectedRows(closeout.value))
const hasNowColumns = computed(() => closeout.value?.live_expected !== null && typeof closeout.value?.live_expected === 'object')
const depositRows = computed(() => buildCloseoutDepositRows(closeout.value))
const verifyText = computed(() => buildVerifyConfirmText(closeout.value))
const historyLines = computed(() => buildCloseoutHistoryLines(closeout.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCloseout() {
  const requestId = ++closeoutRequestId
  isNotFound.value = false
  if (closeoutId.value === null) {
    closeout.value = null
    isNotFound.value = true
    return
  }
  isCloseoutLoading.value = true
  try {
    const closeoutResponse = await fetchCloseout(closeoutId.value)
    if (requestId !== closeoutRequestId) return
    closeout.value = closeoutResponse?.cashier_closeout ?? null
  } catch (error) {
    if (requestId !== closeoutRequestId) return
    closeout.value = null
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === closeoutRequestId) isCloseoutLoading.value = false
  }
}

async function confirmVerify() {
  if (isVerifying.value || !closeout.value) return
  isVerifying.value = true
  try {
    const verifyResponse = await verifyCloseout(closeout.value.id)
    closeout.value = verifyResponse?.cashier_closeout ?? closeout.value
    toast.success(VERIFIED_MESSAGE)
  } catch (error) {
    toastRequestError(error, VERIFY_FAILED_MESSAGE)
    if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY) loadCloseout()
  } finally {
    isVerifying.value = false
    isVerifyOpen.value = false
  }
}

function handleReopenChanged() {
  isReopenOpen.value = false
  loadCloseout()
}

function printCloseout() {
  window.print()
}

watch(closeoutId, loadCloseout, { immediate: true })
</script>

<template>
  <SkeletonRegion v-if="isCloseoutLoading && !closeout" class="space-y-4">
    <SkeletonActionRow :action-count="2" />
    <SkeletonFieldList
      :field-count="3"
      grid-class="grid grid-cols-1 gap-3 sm:grid-cols-3"
      item-class="rounded-lg border border-line bg-surface px-4 py-3"
    />
    <SkeletonPanel>
      <SkeletonTable
        :columns="SKELETON_EXPECTED_COLUMNS"
        :align-by-key="SKELETON_EXPECTED_ALIGN_BY_KEY"
        :cell-class="SKELETON_CELL_CLASS"
        :row-count="4"
      />
    </SkeletonPanel>
    <SkeletonPanel>
      <SkeletonTable
        :columns="SKELETON_DEPOSIT_COLUMNS"
        :align-by-key="SKELETON_DEPOSIT_ALIGN_BY_KEY"
        :cell-class="SKELETON_CELL_CLASS"
        :row-count="3"
      />
    </SkeletonPanel>
  </SkeletonRegion>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: CLOSEOUTS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">{{ BACK_LABEL }}</RouterLink>
  </section>

  <template v-if="closeout">
    <div class="space-y-4 print:hidden">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <RouterLink :to="{ name: CLOSEOUTS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>
        <div class="flex flex-wrap items-center gap-2">
          <span v-if="statusChip" :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          <span v-if="closeout.is_changed_after_close" :class="[CHIP_CLASS, CHANGED_AFTER_CLOSE_CHIP.colorClass]">
            {{ CHANGED_AFTER_CLOSE_CHIP.label }}
          </span>
          <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printCloseout">
            <Printer :size="16" aria-hidden="true" />
            Print
          </button>
          <button v-if="closeout.can_reopen" type="button" :class="SECONDARY_BUTTON_CLASS" @click="isReopenOpen = true">
            Reopen
          </button>
          <button v-if="closeout.can_verify" type="button" :class="PRIMARY_BUTTON_CLASS" @click="isVerifyOpen = true">
            {{ VERIFY_LABEL }}
          </button>
        </div>
      </div>

      <section v-if="closeout.is_changed_after_close" role="alert" class="rounded-lg border border-danger bg-danger-soft px-4 py-3">
        <p class="text-sm font-semibold text-danger">{{ CHANGED_TEXT }}</p>
      </section>

      <ul v-if="historyLines.length > 0" class="space-y-1 text-sm text-ink-muted">
        <li v-for="historyLine in historyLines" :key="historyLine">{{ historyLine }}</li>
      </ul>

      <CloseoutOverShortSummary
        :expected-cents="readExpectedDrawerCents(closeout)"
        :counted-cents="readCountedCents(closeout)"
        :over-short-cents="readOverShortCents(closeout)"
      />

      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">{{ EXPECTED_TITLE }}</h2>
        </div>
        <CloseoutExpectedTable :rows="expectedRows" :has-now-columns="hasNowColumns" />
      </section>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-baseline justify-between gap-3 border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">{{ DEPOSITS_TITLE }}</h2>
          <p class="text-xs text-ink-muted">
            Deposited <span class="font-semibold tabular-nums text-ink">{{ formatPeso(closeout.deposited_total) }}</span>
            · Remaining <span class="font-semibold tabular-nums text-ink">{{ formatPeso(closeout.remaining_amount) }}</span>
          </p>
        </div>
        <p v-if="depositRows.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">{{ NO_DEPOSITS_TEXT }}</p>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-parchment">
              <tr>
                <th scope="col" :class="HEADER_CLASS">Deposit no.</th>
                <th scope="col" :class="HEADER_CLASS">Date</th>
                <th scope="col" :class="[HEADER_CLASS, 'text-right']">Cash</th>
                <th scope="col" :class="[HEADER_CLASS, 'text-right']">Checks</th>
                <th scope="col" :class="[HEADER_CLASS, 'text-right']">Total</th>
                <th scope="col" :class="HEADER_CLASS">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="depositRow in depositRows" :key="depositRow.key" class="border-t border-line">
                <td class="px-4 py-2.5">
                  <RouterLink
                    :to="{ name: BANK_DEPOSIT_DETAIL_ROUTE_NAME, params: { depositId: depositRow.depositId } }"
                    class="rounded-md font-mono text-xs font-semibold tabular-nums text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
                  >
                    {{ depositRow.numberText }}
                  </RouterLink>
                </td>
                <td class="px-4 py-2.5 tabular-nums text-ink">{{ depositRow.dateText }}</td>
                <td class="px-4 py-2.5 text-right tabular-nums text-ink">{{ depositRow.cashText }}</td>
                <td class="px-4 py-2.5 text-right tabular-nums text-ink">{{ depositRow.checkText }}</td>
                <td class="px-4 py-2.5 text-right tabular-nums text-ink">{{ depositRow.amountText }}</td>
                <td class="px-4 py-2.5">
                  <span :class="[CHIP_CLASS, depositRow.statusChip.colorClass]">{{ depositRow.statusChip.label }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <CloseoutReportSheet :closeout="closeout" :school-name="schoolName" />

    <ConfirmDialog
      :is-open="isVerifyOpen"
      :title="VERIFY_TITLE"
      :message="verifyText"
      :confirm-label="VERIFY_LABEL"
      :is-loading="isVerifying"
      @confirm="confirmVerify"
      @cancel="isVerifyOpen = false"
    />
    <CloseoutReopenModalView :is-open="isReopenOpen" :closeout="closeout" @close="isReopenOpen = false" @changed="handleReopenChanged" />
  </template>
</template>
