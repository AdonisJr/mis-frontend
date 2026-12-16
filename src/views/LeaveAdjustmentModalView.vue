<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import LeaveAdjustmentFields from '@/components/LeaveAdjustmentFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createLeaveAdjustment } from '@/services/leaveBalanceService.js'
import {
  buildLeaveAdjustmentPayload,
  createLeaveAdjustmentForm,
  findLeaveAdjustmentErrors,
  findPendingWarning,
} from '@/utils/leaveBalanceForm.js'

const FORM_ID = 'leave-adjustment-form'
const MODAL_TITLE = 'Adjust leave balance'
const HTTP_UNPROCESSABLE_ENTITY = 422

const SAVE_FAILED_MESSAGE = 'Could not adjust the balance.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Balance adjusted.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  balanceRow: { type: Object, default: null },
  leaveTypeOptions: { type: Array, default: () => [] },
  yearOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createLeaveAdjustmentForm(null, ''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isContextFixed = computed(() => props.balanceRow?.balanceId !== null && props.balanceRow?.balanceId !== undefined)
const employeeText = computed(() => {
  if (props.balanceRow === null) return ''
  return `${props.balanceRow.employeeName} (${props.balanceRow.employeeNo})`
})
// a fixed row keeps its own type selectable even when it is no longer an active balance type
const typeChoices = computed(() => {
  const ownTypeId = String(props.balanceRow?.leaveTypeId ?? '')
  const isOwnTypeListed = props.leaveTypeOptions.some((typeOption) => typeOption.value === ownTypeId)
  if (!isContextFixed.value || isOwnTypeListed) return props.leaveTypeOptions
  return [...props.leaveTypeOptions, { value: ownTypeId, label: props.balanceRow.type }]
})
const adjustmentContext = computed(() => ({
  isBalanceBased: formValues.value.leave_type_id === '' || typeChoices.value.some((typeOption) => typeOption.value === formValues.value.leave_type_id),
  availableText: isContextFixed.value ? props.balanceRow.availableText : null,
  pendingText: isContextFixed.value ? props.balanceRow.pendingText : null,
}))
const warningText = computed(() => findPendingWarning(formValues.value, adjustmentContext.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createLeaveAdjustmentForm(props.balanceRow, String(props.balanceRow?.year ?? ''))
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (!isInvalid) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = validationErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

async function saveAdjustment() {
  if (isSaving.value) return
  fieldErrors.value = findLeaveAdjustmentErrors(formValues.value, adjustmentContext.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createLeaveAdjustment(buildLeaveAdjustmentPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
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
    if (isNowOpen) resetModal()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveAdjustment">
      <LeaveAdjustmentFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :leave-type-options="typeChoices"
        :year-options="yearOptions"
        :employee-text="employeeText"
        :is-context-fixed="isContextFixed"
        :is-disabled="isSaving"
        :warning-text="warningText"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
