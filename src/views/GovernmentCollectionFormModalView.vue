<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import GovernmentCollectionAllocationPreview from '@/components/GovernmentCollectionAllocationPreview.vue'
import Modal from '@/components/modal/Modal.vue'
import SkeletonAmountLines from '@/components/SkeletonAmountLines.vue'
import SkeletonFormFields from '@/components/SkeletonFormFields.vue'
import SkeletonItemList from '@/components/SkeletonItemList.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { fetchAllAccounts } from '@/services/accountService.js'
import { recordGovernmentCollection } from '@/services/governmentClaimService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPostingMappings } from '@/services/postingSettingsService.js'
import { findDefaultBankAccountId } from '@/utils/bankDepositDisplay.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  COLLECTION_REFERENCE_MAX_LENGTH,
  COLLECTION_REMARKS_MAX_LENGTH,
  buildAllocationPreviewRows,
  buildCollectionPayload,
  buildLineIdErrorIndex,
  computeAllocation,
  createCollectionForm,
  findAllocationErrors,
  findCollectionHeaderErrors,
  listOpenLines,
  preselectOldestLines,
  toggleAllocatedLine,
} from '@/utils/governmentCollectionForm.js'
import { listAccountOptions } from '@/utils/journalEntryDisplay.js'
import { formatPesoFromCents, formatSignedPesoFromCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FORM_ID = 'government-collection-form'
const MODAL_TITLE = 'Record collection'
const HTTP_UNPROCESSABLE_ENTITY = 422
const STATUS_FIELD = 'status'
const LINE_IDS_FIELD = 'line_ids'
const DATE_LABEL = 'Collection date'
const AMOUNT_LABEL = 'Amount'
const REFERENCE_LABEL = 'Check, LDDAP or bank reference'
const BANK_LABEL = 'Bank account'
const BANK_PLACEHOLDER = 'Use the default Cash in bank account'
const REMARKS_LABEL = 'Remarks'
const SKELETON_ITEM_CLASS = 'flex items-center gap-3 rounded-md border border-line px-3 py-2'
const LOAD_FAILED_MESSAGE = 'Could not load the collection options.'
const SAVE_FAILED_MESSAGE = 'Could not record the collection.'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  claim: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const todayIso = toIsoDate(new Date())

const accountOptions = ref([])
const collectionForm = ref(createCollectionForm(todayIso, null))
const fieldErrors = ref({})
const lineErrorIndex = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let loadRequestId = 0

const toast = useToast()

const openLines = computed(() => listOpenLines(props.claim))
const allocation = computed(() => computeAllocation(openLines.value, collectionForm.value))
const previewRows = computed(() => buildAllocationPreviewRows(openLines.value, collectionForm.value.selectedLineIds))
const amountText = computed(() =>
  allocation.value.amountCents === null ? NO_VALUE_LABEL : formatPesoFromCents(allocation.value.amountCents),
)
const differenceText = computed(() =>
  allocation.value.differenceCents === null ? NO_VALUE_LABEL : formatSignedPesoFromCents(allocation.value.differenceCents),
)
const isDifferent = computed(() => allocation.value.differenceCents !== null && allocation.value.differenceCents !== 0)
const rowErrors = computed(() => buildRowErrors(fieldErrors.value))

function buildRowErrors(serverErrors) {
  const rowErrorMap = {}
  for (const [lineId, payloadIndex] of Object.entries(lineErrorIndex.value)) {
    const rowError = getFirstFieldError(serverErrors, `${LINE_IDS_FIELD}.${payloadIndex}`)
    if (rowError !== '') rowErrorMap[lineId] = rowError
  }
  return rowErrorMap
}

function fieldError(fieldKey) {
  return getFirstFieldError(fieldErrors.value, fieldKey)
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  accountOptions.value = []
  collectionForm.value = createCollectionForm(todayIso, null)
  fieldErrors.value = {}
  lineErrorIndex.value = {}
  isSaving.value = false
}

async function loadOptions() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const [accountResponse, mappingResponse] = await Promise.all([
      fetchAllAccounts({ status: 'active', type: 'asset' }),
      fetchPostingMappings(),
    ])
    if (requestId !== loadRequestId) return
    accountOptions.value = listAccountOptions(accountResponse?.accounts)
    const defaultAccountId = findDefaultBankAccountId(mappingResponse?.posting_mappings)
    collectionForm.value = createCollectionForm(todayIso, defaultAccountId)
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

function updateAmount(nextAmount) {
  collectionForm.value.amount = nextAmount
  collectionForm.value.selectedLineIds = preselectOldestLines(openLines.value, nextAmount)
}

function toggleLine(lineId) {
  collectionForm.value.selectedLineIds = toggleAllocatedLine(collectionForm.value.selectedLineIds, lineId)
}

function findAllErrors() {
  return {
    ...findCollectionHeaderErrors(collectionForm.value, todayIso),
    ...findAllocationErrors(collectionForm.value, openLines.value),
  }
}

function applySaveError(error) {
  const serverErrors = error.response?.data?.errors
  const isUnprocessable = error.response?.status === HTTP_UNPROCESSABLE_ENTITY
  if (isUnprocessable && serverErrors?.[STATUS_FIELD]) {
    toast.error(serverErrors[STATUS_FIELD][0])
    emit('saved', null)
    return
  }
  if (isUnprocessable && serverErrors) fieldErrors.value = serverErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveCollection() {
  if (isSaving.value || isLoading.value) return
  fieldErrors.value = findAllErrors()
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  lineErrorIndex.value = buildLineIdErrorIndex(collectionForm.value, openLines.value)
  try {
    const collectionResponse = await recordGovernmentCollection(
      props.claim.id,
      buildCollectionPayload(collectionForm.value, openLines.value),
    )
    toast.success(`Collection of ${amountText.value} recorded.`)
    emit('saved', collectionResponse.government_claim)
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
      <div class="space-y-3">
        <SkeletonFormFields :field-count="4" grid-class="grid grid-cols-1 gap-3 sm:grid-cols-2" />
        <SkeletonFormFields :field-count="1" grid-class="grid grid-cols-1" />
      </div>
      <SkeletonItemList :item-count="3" list-class="space-y-2" :item-class="SKELETON_ITEM_CLASS" has-checkbox />
      <SkeletonAmountLines :line-count="1" />
    </SkeletonRegion>
    <form v-else :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveCollection">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="government-collection-date" :class="LABEL_CLASS">{{ DATE_LABEL }}</label>
          <input
            id="government-collection-date"
            v-model="collectionForm.collectionDate"
            type="date"
            :max="todayIso"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('collection_date') !== ''"
          />
          <p v-if="fieldError('collection_date') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('collection_date') }}
          </p>
        </div>
        <div>
          <label for="government-collection-amount" :class="LABEL_CLASS">{{ AMOUNT_LABEL }}</label>
          <input
            id="government-collection-amount"
            :value="collectionForm.amount"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            :class="INPUT_CLASS"
            class="text-right tabular-nums"
            :disabled="isSaving"
            :aria-invalid="fieldError('amount') !== ''"
            @input="updateAmount($event.target.value)"
          />
          <p v-if="fieldError('amount') !== ''" role="alert" class="mt-1 text-xs text-danger">{{ fieldError('amount') }}</p>
        </div>
        <div>
          <label for="government-collection-reference" :class="LABEL_CLASS">{{ REFERENCE_LABEL }}</label>
          <input
            id="government-collection-reference"
            v-model="collectionForm.referenceNo"
            type="text"
            autocomplete="off"
            :maxlength="COLLECTION_REFERENCE_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('reference_no') !== ''"
          />
          <p v-if="fieldError('reference_no') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('reference_no') }}
          </p>
        </div>
        <div>
          <label for="government-collection-bank" :class="LABEL_CLASS">{{ BANK_LABEL }}</label>
          <select
            id="government-collection-bank"
            v-model="collectionForm.bankAccountId"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('bank_account_id') !== ''"
          >
            <option value="">{{ BANK_PLACEHOLDER }}</option>
            <option v-for="accountOption in accountOptions" :key="accountOption.value" :value="accountOption.value">
              {{ accountOption.label }}
            </option>
          </select>
          <p v-if="fieldError('bank_account_id') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('bank_account_id') }}
          </p>
        </div>
        <div class="sm:col-span-2">
          <label for="government-collection-remarks" :class="LABEL_CLASS">{{ REMARKS_LABEL }}</label>
          <input
            id="government-collection-remarks"
            v-model="collectionForm.remarks"
            type="text"
            autocomplete="off"
            :maxlength="COLLECTION_REMARKS_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('remarks') !== ''"
          />
          <p v-if="fieldError('remarks') !== ''" role="alert" class="mt-1 text-xs text-danger">{{ fieldError('remarks') }}</p>
        </div>
      </div>

      <GovernmentCollectionAllocationPreview
        :rows="previewRows"
        :selected-total-text="formatPesoFromCents(allocation.selectedCents)"
        :amount-text="amountText"
        :difference-text="differenceText"
        :is-different="isDifferent"
        :error-text="fieldError(LINE_IDS_FIELD)"
        :row-errors="rowErrors"
        @toggle="toggleLine"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving || isLoading" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
        <template v-if="isSaving">Saving…</template>
        <template v-else>Record collection</template>
      </button>
    </template>
  </Modal>
</template>
