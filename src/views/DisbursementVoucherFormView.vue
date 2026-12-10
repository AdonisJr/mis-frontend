<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import DisbursementLineGrid from '@/components/DisbursementLineGrid.vue'
import DisbursementVoucherFormFields from '@/components/DisbursementVoucherFormFields.vue'
import DisbursementVoucherTotals from '@/components/DisbursementVoucherTotals.vue'
import { DISBURSEMENT_VOUCHERS_ROUTE_NAME, DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchAllAccounts } from '@/services/accountService.js'
import {
  createDisbursementVoucher,
  fetchDisbursementVoucher,
  updateDisbursementVoucher,
} from '@/services/disbursementVoucherService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPayees } from '@/services/payeeService.js'
import { fetchPostingMappings } from '@/services/postingSettingsService.js'
import { VOUCHER_FORM_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  applyDefaultSourceAccount,
  applyPayeeChange,
  applyPaymentMethodChange,
  applySourceAccountPick,
  buildFormFromVoucher,
  buildVoucherPayload,
  createEmptyVoucherForm,
  findDefaultSourceAccountId,
  findVoucherFormErrors,
  listLineAccounts,
  listSourceAccountOptions,
  listSourceAccounts,
} from '@/utils/disbursementVoucherForm.js'
import { computeVoucherTotals } from '@/utils/disbursementVoucherTotals.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { buildLineAccountOptions } from '@/utils/journalLineGrid.js'
import { listPayeeOptions } from '@/utils/payeeDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import EntryFormSkeleton from '@/components/EntryFormSkeleton.vue'
import SkeletonFormFields from '@/components/SkeletonFormFields.vue'

const HTTP_NOT_FOUND = 404
const SKELETON_LINE_CELL_WIDTH_CLASSES = ['flex-1', 'flex-1', 'w-32', 'w-9.5']
const NOT_FOUND_TEXT = 'This voucher does not exist.'
const BACK_LABEL = 'Back to disbursements'

const LOAD_FAILED_MESSAGE = 'Could not load the voucher form.'
const SAVE_FAILED_MESSAGE = 'Could not save the voucher.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Voucher saved.'
const NOT_DRAFT_MESSAGE = 'Only a draft voucher can be edited.'

const LINK_CLASS =
  'inline-block text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_LINK_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const todayIso = toIsoDate(new Date())

const formValues = ref(createEmptyVoucherForm(todayIso))
const fieldErrors = ref({})
const storedVoucher = ref(null)
const activeAccounts = ref([])
const activePayees = ref([])
const postingMappings = ref([])
const isLoading = ref(false)
const isNotFound = ref(false)
const isSaving = ref(false)
let loadRequestId = 0

const voucherId = computed(() => toRecordId(route.params.voucherId))
const isEditing = computed(() => voucherId.value !== null)
const voucherTotals = computed(() => computeVoucherTotals(formValues.value.lines, formValues.value.withholdingAmount))
const payeeOptions = computed(() => listPayeeOptions(activePayees.value, storedVoucher.value?.payee))
const sourceAccountOptions = computed(() =>
  listSourceAccountOptions(listSourceAccounts(activeAccounts.value), storedVoucher.value?.source_account),
)
const lineAccountOptions = computed(() =>
  buildLineAccountOptions(listLineAccounts(activeAccounts.value), storedVoucher.value?.lines ?? []),
)
const cancelTarget = computed(() =>
  isEditing.value
    ? { name: DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME, params: { voucherId: String(voucherId.value) } }
    : { name: DISBURSEMENT_VOUCHERS_ROUTE_NAME },
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function openDetail(detailVoucherId) {
  router.replace({ name: DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME, params: { voucherId: String(detailVoucherId) } })
}

function resetForm() {
  formValues.value = createEmptyVoucherForm(todayIso)
  fieldErrors.value = {}
  storedVoucher.value = null
  isNotFound.value = false
}

async function loadEditedVoucher(requestId) {
  const voucherResponse = await fetchDisbursementVoucher(voucherId.value)
  if (requestId !== loadRequestId) return
  const loadedVoucher = voucherResponse?.disbursement_voucher
  if (loadedVoucher?.can_edit !== true) {
    toast.error(NOT_DRAFT_MESSAGE)
    openDetail(voucherId.value)
    return
  }
  storedVoucher.value = loadedVoucher
  formValues.value = buildFormFromVoucher(loadedVoucher)
}

function applyNewVoucherDefaults() {
  const defaultAccountId = findDefaultSourceAccountId(postingMappings.value, formValues.value.paymentMethod)
  formValues.value = applyDefaultSourceAccount(formValues.value, defaultAccountId)
}

async function loadForm() {
  const requestId = ++loadRequestId
  resetForm()
  isLoading.value = true
  try {
    const [accountResponse, payeeResponse, mappingResponse] = await Promise.all([
      fetchAllAccounts({ status: 'active' }),
      fetchAllPayees({ status: 'active' }),
      fetchPostingMappings(),
    ])
    if (requestId !== loadRequestId) return
    activeAccounts.value = accountResponse?.accounts ?? []
    activePayees.value = payeeResponse?.payees ?? []
    postingMappings.value = mappingResponse?.posting_mappings ?? []
    if (isEditing.value) await loadEditedVoucher(requestId)
    else applyNewVoucherDefaults()
  } catch (error) {
    if (requestId !== loadRequestId) return
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function updateHeader(nextForm) {
  formValues.value = nextForm
}

function updateLines(nextLines) {
  formValues.value = { ...formValues.value, lines: nextLines }
}

function changePayee(payeeIdText) {
  const pickedPayee = activePayees.value.find((payee) => String(payee.id) === payeeIdText) ?? null
  formValues.value = applyPayeeChange(formValues.value, pickedPayee)
}

function changeMethod(nextMethod) {
  const methodForm = applyPaymentMethodChange(formValues.value, nextMethod)
  const defaultAccountId = findDefaultSourceAccountId(postingMappings.value, nextMethod)
  formValues.value = applyDefaultSourceAccount(methodForm, defaultAccountId)
}

function pickSourceAccount(accountIdText) {
  formValues.value = applySourceAccountPick(formValues.value, accountIdText)
}

function validateForm() {
  fieldErrors.value = findVoucherFormErrors(formValues.value, todayIso)
  if (Object.keys(fieldErrors.value).length === 0) return true
  toast.error(INVALID_FIELDS_MESSAGE)
  return false
}

function submitVoucherForm() {
  const voucherPayload = buildVoucherPayload(formValues.value)
  if (isEditing.value) return updateDisbursementVoucher(voucherId.value, voucherPayload)
  return createDisbursementVoucher(voucherPayload)
}

function applySaveError(error) {
  if (error.response?.status === HTTP_NOT_FOUND) {
    isNotFound.value = true
    return
  }
  const routedError = routeValidationError(error, VOUCHER_FORM_ERROR_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (!routedError.shouldReload) {
    if (Object.keys(routedError.fieldErrors).length === 0) toastRequestError(error, SAVE_FAILED_MESSAGE)
    return
  }
  toast.error(routedError.message || SAVE_FAILED_MESSAGE)
  if (isEditing.value) openDetail(voucherId.value)
}

async function saveDraft() {
  if (isSaving.value || isLoading.value || !validateForm()) return
  isSaving.value = true
  try {
    const saveResponse = await submitVoucherForm()
    toast.success(SAVE_SUCCESS_MESSAGE)
    openDetail(saveResponse?.disbursement_voucher?.id ?? voucherId.value)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(voucherId, loadForm, { immediate: true })
</script>

<template>
  <EntryFormSkeleton v-if="isLoading" :button-count="2" :line-cell-width-classes="SKELETON_LINE_CELL_WIDTH_CLASSES">
    <SkeletonFormFields :field-count="4" grid-class="grid gap-4 sm:grid-cols-2" />
    <SkeletonFormFields :field-count="1" grid-class="space-y-4" input-height-class="h-14.5" />
    <SkeletonFormFields :field-count="3" grid-class="grid gap-4 sm:grid-cols-3" />
  </EntryFormSkeleton>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: DISBURSEMENT_VOUCHERS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2">{{ BACK_LABEL }}</RouterLink>
  </section>

  <div v-if="!isLoading && !isNotFound" class="space-y-4">
    <RouterLink :to="{ name: DISBURSEMENT_VOUCHERS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>
    <form novalidate class="space-y-4 rounded-lg border border-line bg-surface p-4" @submit.prevent="saveDraft">
      <DisbursementVoucherFormFields
        :model-value="formValues"
        :payee-options="payeeOptions"
        :source-account-options="sourceAccountOptions"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        @update:model-value="updateHeader"
        @change-payee="changePayee"
        @change-method="changeMethod"
        @pick-source-account="pickSourceAccount"
      />
      <DisbursementLineGrid
        :model-value="formValues.lines"
        :account-options="lineAccountOptions"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        @update:model-value="updateLines"
      />
      <DisbursementVoucherTotals :voucher-totals="voucherTotals" />
      <div class="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <RouterLink :to="cancelTarget" :class="SECONDARY_LINK_CLASS">Cancel</RouterLink>
        <button type="submit" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
          {{ isSaving ? 'Saving…' : 'Save draft' }}
        </button>
      </div>
    </form>
  </div>
</template>
