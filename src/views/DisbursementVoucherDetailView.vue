<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import DisbursementVoucherSheet from '@/components/DisbursementVoucherSheet.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { DISBURSEMENT_VOUCHERS_ROUTE_NAME, DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME } from '@/routeNames.js'
import { DISBURSEMENT_APPROVER_ROLES } from '@/routeRoles.js'
import {
  approveDisbursementVoucher,
  cancelDisbursementVoucher,
  fetchDisbursementVoucher,
} from '@/services/disbursementVoucherService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { useAuthStore } from '@/stores/authStore.js'
import DisbursementReleaseModalView from '@/views/DisbursementReleaseModalView.vue'
import DisbursementVoidModalView from '@/views/DisbursementVoidModalView.vue'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  VOUCHER_LINE_COLUMNS,
  buildApproveConfirmText,
  buildAuditItems,
  buildCancelConfirmText,
  buildPaymentDetailItems,
  buildVoucherLineRows,
  buildVoucherTotalItems,
  formatVoucherNumber,
  getVoucherStatusChip,
  readVoucherActions,
} from '@/utils/disbursementVoucherDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import SkeletonActionRow from '@/components/SkeletonActionRow.vue'
import SkeletonAmountLines from '@/components/SkeletonAmountLines.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { SKELETON_ALIGN_END } from '@/utils/skeletonLayout.js'

const HTTP_NOT_FOUND = 404
const DIALOG_APPROVE = 'approve'
const DIALOG_CANCEL = 'cancel'
const DIALOG_RELEASE = 'release'
const DIALOG_VOID = 'void'
const NO_DIALOG = ''
const NOT_FOUND_TEXT = 'This voucher does not exist.'
const SKELETON_LINE_ALIGN_BY_KEY = { amount: SKELETON_ALIGN_END }
const BACK_LABEL = 'Back to disbursements'
const APPROVE_TITLE = 'Approve voucher'
const CANCEL_TITLE = 'Cancel voucher'
const APPROVE_CONFIRM_LABEL = 'Approve'
const CANCEL_CONFIRM_LABEL = 'Cancel voucher'

const LOAD_FAILED_MESSAGE = 'Could not load the voucher.'
const APPROVE_FAILED_MESSAGE = 'Could not approve the voucher.'
const CANCEL_FAILED_MESSAGE = 'Could not cancel the voucher.'
const CANCEL_SUCCESS_MESSAGE = 'Voucher cancelled.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()
const authStore = useAuthStore()

const voucher = ref(null)
const isLoading = ref(false)
const isNotFound = ref(false)
const isActing = ref(false)
const openDialog = ref(NO_DIALOG)
let voucherRequestId = 0

const voucherId = computed(() => toRecordId(route.params.voucherId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const actions = computed(() => readVoucherActions(voucher.value))
const canApproveHere = computed(() => actions.value.canApprove && authStore.hasAnyRole(DISBURSEMENT_APPROVER_ROLES))
const statusChip = computed(() => getVoucherStatusChip(voucher.value?.status))
const numberText = computed(() => formatVoucherNumber(voucher.value))
const lineRows = computed(() => buildVoucherLineRows(voucher.value))
const totalItems = computed(() => buildVoucherTotalItems(voucher.value))
const paymentItems = computed(() => buildPaymentDetailItems(voucher.value))
const auditItems = computed(() => buildAuditItems(voucher.value))
const dateText = computed(() => formatDisplayDate(voucher.value?.voucher_date))
const dialogMessage = computed(() => {
  if (openDialog.value === DIALOG_APPROVE) return buildApproveConfirmText(voucher.value)
  return buildCancelConfirmText(voucher.value)
})
const isConfirmOpen = computed(() => openDialog.value === DIALOG_APPROVE || openDialog.value === DIALOG_CANCEL)
const confirmTitle = computed(() => (openDialog.value === DIALOG_APPROVE ? APPROVE_TITLE : CANCEL_TITLE))
const confirmLabel = computed(() => (openDialog.value === DIALOG_APPROVE ? APPROVE_CONFIRM_LABEL : CANCEL_CONFIRM_LABEL))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadVoucher() {
  const requestId = ++voucherRequestId
  isNotFound.value = false
  if (voucherId.value === null) {
    voucher.value = null
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const voucherResponse = await fetchDisbursementVoucher(voucherId.value)
    if (requestId !== voucherRequestId) return
    voucher.value = voucherResponse?.disbursement_voucher ?? null
  } catch (error) {
    if (requestId !== voucherRequestId) return
    voucher.value = null
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === voucherRequestId) isLoading.value = false
  }
}

function closeDialog() {
  if (isActing.value) return
  openDialog.value = NO_DIALOG
}

function applyChangedVoucher(changedVoucher) {
  openDialog.value = NO_DIALOG
  if (changedVoucher) {
    voucher.value = changedVoucher
    return
  }
  loadVoucher()
}

function applyActionError(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) toast.error(routedError.message || fallbackMessage)
  else toastRequestError(error, fallbackMessage)
  const status = error.response?.status
  if (routedError.shouldReload || status === HTTP_NOT_FOUND || status === HTTP_FORBIDDEN) loadVoucher()
}

async function runAction(performAction, fallbackMessage) {
  if (isActing.value) return
  isActing.value = true
  try {
    const actionResponse = await performAction(voucher.value.id)
    voucher.value = actionResponse?.disbursement_voucher ?? voucher.value
    return actionResponse?.disbursement_voucher
  } catch (error) {
    applyActionError(error, fallbackMessage)
  } finally {
    isActing.value = false
    openDialog.value = NO_DIALOG
  }
}

async function confirmApprove() {
  const approvedVoucher = await runAction(approveDisbursementVoucher, APPROVE_FAILED_MESSAGE)
  if (approvedVoucher) toast.success(`Approved as ${approvedVoucher.voucher_number}.`)
}

async function confirmCancel() {
  const cancelledVoucher = await runAction(cancelDisbursementVoucher, CANCEL_FAILED_MESSAGE)
  if (cancelledVoucher) toast.success(CANCEL_SUCCESS_MESSAGE)
}

function confirmDialog() {
  if (openDialog.value === DIALOG_APPROVE) confirmApprove()
  else confirmCancel()
}

function printVoucher() {
  window.print()
}

watch(voucherId, loadVoucher, { immediate: true })
</script>

<template>
  <SkeletonRegion v-if="isLoading && !voucher" class="space-y-4">
    <SkeletonActionRow :action-count="0" />
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="6" grid-class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2" />
      <div class="overflow-x-auto border-t border-line">
        <SkeletonTable
          :columns="VOUCHER_LINE_COLUMNS"
          :align-by-key="SKELETON_LINE_ALIGN_BY_KEY"
          cell-class="px-4 py-2"
          head-cell-class="px-4 py-2 text-xs uppercase tracking-wider text-ink-muted"
        />
      </div>
      <SkeletonAmountLines :line-count="3" list-class="space-y-1 border-t border-line px-4 py-3" />
      <SkeletonFieldList :field-count="4" grid-class="grid gap-3 border-t border-line px-4 py-3 text-sm sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: DISBURSEMENT_VOUCHERS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">
      {{ BACK_LABEL }}
    </RouterLink>
  </section>

  <template v-if="voucher">
    <div class="space-y-4 print:hidden">
      <RouterLink :to="{ name: DISBURSEMENT_VOUCHERS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="font-mono text-sm font-bold text-ink">{{ numberText }}</h2>
            <span v-if="statusChip" :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          </div>
          <div class="flex flex-wrap gap-2">
            <RouterLink
              v-if="actions.canEdit"
              :to="{ name: DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME, params: { voucherId: String(voucher.id) } }"
              :class="SECONDARY_BUTTON_CLASS"
            >
              Edit
            </RouterLink>
            <button v-if="canApproveHere" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActing" @click="openDialog = DIALOG_APPROVE">
              Approve
            </button>
            <button v-if="actions.canRelease" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActing" @click="openDialog = DIALOG_RELEASE">
              Release
            </button>
            <button v-if="actions.canCancel" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isActing" @click="openDialog = DIALOG_CANCEL">
              Cancel voucher
            </button>
            <button v-if="actions.canVoid" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isActing" @click="openDialog = DIALOG_VOID">
              Void
            </button>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printVoucher">
              <Printer :size="16" aria-hidden="true" />
              Print
            </button>
          </div>
        </div>

        <dl class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-xs text-ink-muted">Payee</dt>
            <dd class="text-ink">{{ voucher.payee?.name }}</dd>
          </div>
          <div>
            <dt class="text-xs text-ink-muted">Voucher date</dt>
            <dd class="text-ink">{{ dateText }}</dd>
          </div>
          <div>
            <dt class="text-xs text-ink-muted">Particulars</dt>
            <dd class="text-ink">{{ voucher.particulars }}</dd>
          </div>
          <div>
            <dt class="text-xs text-ink-muted">Reference no.</dt>
            <dd class="text-ink">{{ voucher.reference_no || '—' }}</dd>
          </div>
        </dl>

        <div class="overflow-x-auto border-t border-line">
          <table class="w-full text-left text-sm">
            <thead class="bg-parchment text-xs uppercase tracking-wider text-ink-muted">
              <tr>
                <th v-for="lineColumn in VOUCHER_LINE_COLUMNS" :key="lineColumn.key" scope="col" class="px-4 py-2">
                  {{ lineColumn.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="lineRow in lineRows" :key="lineRow.key" class="border-t border-line">
                <td class="px-4 py-2 text-ink">{{ lineRow.accountText }}</td>
                <td class="px-4 py-2 text-ink">
                  {{ lineRow.descriptionText }}
                  <span v-if="lineRow.remittanceText" class="block text-xs text-ink-muted">{{ lineRow.remittanceText }}</span>
                </td>
                <td class="px-4 py-2 text-right tabular-nums text-ink">{{ lineRow.amountText }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <dl class="space-y-1 border-t border-line px-4 py-3 text-sm tabular-nums">
          <div v-for="totalItem in totalItems" :key="totalItem.key" class="flex justify-between gap-3">
            <dt class="text-ink-muted">{{ totalItem.label }}</dt>
            <dd class="font-semibold text-ink">{{ totalItem.text }}</dd>
          </div>
        </dl>

        <dl class="grid gap-3 border-t border-line px-4 py-3 text-sm sm:grid-cols-2">
          <div v-for="paymentItem in paymentItems" :key="paymentItem.key">
            <dt class="text-xs text-ink-muted">{{ paymentItem.label }}</dt>
            <dd class="text-ink">{{ paymentItem.text }}</dd>
          </div>
        </dl>

        <dl class="grid gap-3 border-t border-line px-4 py-3 text-sm sm:grid-cols-2">
          <div v-for="auditItem in auditItems" :key="auditItem.key">
            <dt class="text-xs text-ink-muted">{{ auditItem.label }}</dt>
            <dd class="text-ink">{{ auditItem.text }}</dd>
          </div>
        </dl>
      </section>
    </div>

    <DisbursementVoucherSheet :voucher="voucher" :school-name="schoolName" />
  </template>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="confirmTitle"
    :message="dialogMessage"
    :confirm-label="confirmLabel"
    :is-destructive="openDialog === DIALOG_CANCEL"
    :is-loading="isActing"
    @confirm="confirmDialog"
    @cancel="closeDialog"
  />
  <DisbursementReleaseModalView
    :is-open="openDialog === DIALOG_RELEASE"
    :voucher="voucher"
    @close="closeDialog"
    @changed="applyChangedVoucher"
  />
  <DisbursementVoidModalView
    :is-open="openDialog === DIALOG_VOID"
    :voucher="voucher"
    @close="closeDialog"
    @changed="applyChangedVoucher"
  />
</template>
