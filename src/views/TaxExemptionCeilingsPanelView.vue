<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import Modal from '@/components/modal/Modal.vue'
import TaxExemptionCeilingFormFields from '@/components/TaxExemptionCeilingFormFields.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createTaxExemptionCeiling, fetchTaxExemptionCeilings } from '@/services/yearEndPayrollService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildTaxExemptionCeilingPayload,
  createTaxExemptionCeilingForm,
  findTaxExemptionCeilingErrors,
} from '@/utils/taxExemptionCeilingForm.js'
import { CEILING_COLUMNS, buildCeilingRows } from '@/utils/thirteenthMonthDisplay.js'

const FORM_ID = 'tax-exemption-ceiling-form'
const SECTION_TITLE = 'Tax exemption ceilings'
const SECTION_HINT = 'The 13th-month exempt amount uses the ceiling in force on the last day of the year.'
const ADD_LABEL = 'Add ceiling'
const MODAL_TITLE = 'Add tax exemption ceiling'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No tax exemption ceilings yet.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const FORM_FIELD_KEYS = Object.freeze(['key', 'amount', 'effective_from'])
const LOAD_FAILED_MESSAGE = 'Could not load the tax exemption ceilings.'
const SAVE_FAILED_MESSAGE = 'Could not add the ceiling.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Ceiling added.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const emit = defineEmits(['changed'])

const toast = useToast()

const ceilings = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const isSaving = ref(false)
const formValues = ref(createTaxExemptionCeilingForm())
const fieldErrors = ref({})
let listRequestId = 0

const rows = computed(() => buildCeilingRows(ceilings.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCeilings() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const ceilingResponse = await fetchTaxExemptionCeilings()
    if (requestId !== listRequestId) return
    ceilings.value = ceilingResponse?.tax_exemption_ceilings ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function closeForm() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) return toast.error(routedError.message || SAVE_FAILED_MESSAGE)
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveCeiling() {
  if (isSaving.value) return
  fieldErrors.value = findTaxExemptionCeilingErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createTaxExemptionCeiling(buildTaxExemptionCeilingPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadCeilings()
    emit('changed')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(isFormOpen, (isNowOpen) => {
  if (!isNowOpen) return
  formValues.value = createTaxExemptionCeilingForm()
  fieldErrors.value = {}
})

onMounted(loadCeilings)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
        <p class="text-xs text-ink-muted">{{ SECTION_HINT }}</p>
      </div>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <DataTable :columns="CEILING_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-key="{ row }">{{ row.keyText }}</template>
      <template #cell-amount="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.amountText }}</span></template>
      <template #cell-effective_from="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.effectiveFromText }}</span></template>
      <template #cell-status="{ row }">
        <span v-if="row.statusChip" :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
      <template #cell-created_by="{ row }">{{ row.createdByName }}</template>
    </DataTable>
  </section>

  <Modal :is-open="isFormOpen" :title="MODAL_TITLE" @close="closeForm">
    <form :id="FORM_ID" novalidate @submit.prevent="saveCeiling">
      <TaxExemptionCeilingFormFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeForm">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : ADD_LABEL }}
      </button>
    </template>
  </Modal>
</template>
