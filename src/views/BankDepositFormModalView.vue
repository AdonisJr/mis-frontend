<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import BankDepositCloseoutPicker from '@/components/BankDepositCloseoutPicker.vue'
import Modal from '@/components/modal/Modal.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonFormFields from '@/components/SkeletonFormFields.vue'
import SkeletonItemList from '@/components/SkeletonItemList.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllAccounts } from '@/services/accountService.js'
import { createBankDeposit, fetchUndepositedCollections } from '@/services/bankDepositService.js'
import { fetchPostingMappings } from '@/services/postingSettingsService.js'
import { findDefaultBankAccountId } from '@/utils/bankDepositDisplay.js'
import {
  DEPOSIT_REMARKS_MAX_LENGTH,
  SLIP_REFERENCE_MAX_LENGTH,
  applyLineCashChange,
  applyLineCheckChange,
  buildBankDepositPayload,
  buildLineErrorIndex,
  computeDepositTotals,
  createBankDepositForm,
  findDepositHeaderErrors,
  findDepositLineErrors,
  listSelectedLines,
  toggleCloseoutLine,
} from '@/utils/bankDepositForm.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { listAccountOptions } from '@/utils/journalEntryDisplay.js'
import { formatPesoFromCents } from '@/utils/moneyDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FORM_ID = 'bank-deposit-form'
const MODAL_TITLE = 'New bank deposit'
const HTTP_UNPROCESSABLE_ENTITY = 422
const DATE_LABEL = 'Deposit date'
const BANK_LABEL = 'Bank account'
const BANK_PLACEHOLDER = 'Choose a bank account'
const SLIP_LABEL = 'Slip no.'
const REMARKS_LABEL = 'Remarks'
const SKELETON_ITEM_CLASS = 'flex items-center gap-3 rounded-md border border-line px-3 py-2'
const LOAD_FAILED_MESSAGE = 'Could not load the deposit options.'
const SAVE_FAILED_MESSAGE = 'Could not record the deposit.'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['close', 'saved'])

const todayIso = toIsoDate(new Date())

const closeoutRows = ref([])
const accountOptions = ref([])
const depositForm = ref(createBankDepositForm(todayIso, null))
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let loadRequestId = 0

const toast = useToast()

const selectedLines = computed(() => listSelectedLines(depositForm.value, closeoutRows.value))
const errorIndexById = computed(() => buildLineErrorIndex(selectedLines.value))
const totals = computed(() => computeDepositTotals(selectedLines.value))
const dateError = computed(() => getFirstFieldError(fieldErrors.value, 'deposit_date'))
const bankError = computed(() => getFirstFieldError(fieldErrors.value, 'bank_account_id'))
const slipError = computed(() => getFirstFieldError(fieldErrors.value, 'slip_reference'))
const remarksError = computed(() => getFirstFieldError(fieldErrors.value, 'remarks'))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  closeoutRows.value = []
  accountOptions.value = []
  depositForm.value = createBankDepositForm(todayIso, null)
  fieldErrors.value = {}
  isSaving.value = false
}

async function loadOptions() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const [undepositedResponse, accountResponse, mappingResponse] = await Promise.all([
      fetchUndepositedCollections(),
      fetchAllAccounts({ status: 'active', type: 'asset' }),
      fetchPostingMappings(),
    ])
    if (requestId !== loadRequestId) return
    closeoutRows.value = undepositedResponse?.undeposited_closeouts ?? []
    accountOptions.value = listAccountOptions(accountResponse?.accounts)
    const defaultAccountId = findDefaultBankAccountId(mappingResponse?.posting_mappings)
    depositForm.value = createBankDepositForm(todayIso, defaultAccountId)
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function toggleRow(closeoutRow) {
  depositForm.value = toggleCloseoutLine(depositForm.value, closeoutRow)
}

function updateCash(closeoutId, cashText) {
  depositForm.value.lines[closeoutId] = applyLineCashChange(depositForm.value.lines[closeoutId], cashText)
}

function updateCheck(closeoutId, checkText) {
  depositForm.value.lines[closeoutId] = applyLineCheckChange(depositForm.value.lines[closeoutId], checkText)
}

function findAllErrors() {
  return {
    ...findDepositHeaderErrors(depositForm.value, todayIso),
    ...findDepositLineErrors(selectedLines.value),
  }
}

function applySaveError(error) {
  const serverErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && serverErrors) fieldErrors.value = serverErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveDeposit() {
  if (isSaving.value || isLoading.value) return
  fieldErrors.value = findAllErrors()
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    const depositResponse = await createBankDeposit(buildBankDepositPayload(depositForm.value, selectedLines.value))
    toast.success(`Deposit ${depositResponse.bank_deposit.deposit_number} recorded.`)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (!isNowOpen) return
    resetModal()
    loadOptions()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <SkeletonRegion v-if="isLoading" class="space-y-4">
      <SkeletonFormFields :field-count="4" grid-class="grid grid-cols-1 gap-3 sm:grid-cols-2" />
      <SkeletonItemList :item-count="3" list-class="space-y-2" :item-class="SKELETON_ITEM_CLASS" has-checkbox />
      <SkeletonFieldList
        :field-count="3"
        grid-class="grid grid-cols-3 gap-3 rounded-md bg-parchment px-4 py-3 text-sm"
        block-color-class="bg-line"
      />
    </SkeletonRegion>
    <form v-else :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveDeposit">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="deposit-date" :class="LABEL_CLASS">{{ DATE_LABEL }}</label>
          <input
            id="deposit-date"
            v-model="depositForm.deposit_date"
            type="date"
            :max="todayIso"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="dateError !== ''"
          />
          <p v-if="dateError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ dateError }}</p>
        </div>
        <div>
          <label for="deposit-bank" :class="LABEL_CLASS">{{ BANK_LABEL }}</label>
          <select
            id="deposit-bank"
            v-model="depositForm.bank_account_id"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="bankError !== ''"
          >
            <option value="">{{ BANK_PLACEHOLDER }}</option>
            <option v-for="accountOption in accountOptions" :key="accountOption.value" :value="accountOption.value">
              {{ accountOption.label }}
            </option>
          </select>
          <p v-if="bankError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ bankError }}</p>
        </div>
        <div>
          <label for="deposit-slip" :class="LABEL_CLASS">{{ SLIP_LABEL }}</label>
          <input
            id="deposit-slip"
            v-model="depositForm.slip_reference"
            type="text"
            autocomplete="off"
            :maxlength="SLIP_REFERENCE_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="slipError !== ''"
          />
          <p v-if="slipError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ slipError }}</p>
        </div>
        <div>
          <label for="deposit-remarks" :class="LABEL_CLASS">{{ REMARKS_LABEL }}</label>
          <input
            id="deposit-remarks"
            v-model="depositForm.remarks"
            type="text"
            autocomplete="off"
            :maxlength="DEPOSIT_REMARKS_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="remarksError !== ''"
          />
          <p v-if="remarksError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ remarksError }}</p>
        </div>
      </div>

      <BankDepositCloseoutPicker
        :rows="closeoutRows"
        :lines="depositForm.lines"
        :field-errors="fieldErrors"
        :error-index-by-id="errorIndexById"
        @toggle="toggleRow"
        @update:cash="updateCash"
        @update:check="updateCheck"
      />

      <dl class="grid grid-cols-3 gap-3 rounded-md bg-parchment px-4 py-3 text-sm" aria-live="polite">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Cash</dt>
          <dd class="font-bold tabular-nums text-ink">{{ formatPesoFromCents(totals.cashCents) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Checks</dt>
          <dd class="font-bold tabular-nums text-ink">{{ formatPesoFromCents(totals.checkCents) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Total</dt>
          <dd class="font-bold tabular-nums text-ink">{{ formatPesoFromCents(totals.totalCents) }}</dd>
        </div>
      </dl>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving || isLoading" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
        <template v-if="isSaving">Saving…</template>
        <template v-else>Record deposit</template>
      </button>
    </template>
  </Modal>
</template>
