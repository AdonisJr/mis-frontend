<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import MaskedValueField from '@/components/MaskedValueField.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { revealEmployeeField } from '@/services/hrEmployeeService.js'
import {
  addRevealedValue,
  getSensitiveDisplayValue,
  getSensitiveFieldLabel,
  removeRevealedValue,
} from '@/utils/sensitiveFieldDisplay.js'

const REVEAL_FAILED_MESSAGE = 'Could not reveal the value.'
const NOT_LISTED_TEXT = 'Nothing stored for this field.'

const props = defineProps({
  employee: { type: Object, required: true },
  fieldKeys: { type: Array, required: true },
})

// the clear values live only here, until Hide, an employee reload or leaving the page
const revealedValues = ref({})
const busyFieldKey = ref('')

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function clearRevealedValues() {
  revealedValues.value = {}
  busyFieldKey.value = ''
}

function isRevealed(fieldKey) {
  return typeof revealedValues.value[fieldKey] === 'string'
}

function canReveal(fieldKey) {
  return props.employee[fieldKey] !== null && props.employee[fieldKey] !== undefined
}

async function revealField(fieldKey) {
  if (busyFieldKey.value !== '') return
  const requestedEmployee = props.employee
  busyFieldKey.value = fieldKey
  try {
    const revealResponse = await revealEmployeeField(requestedEmployee.id, fieldKey)
    if (requestedEmployee !== props.employee) return
    revealedValues.value = addRevealedValue(revealedValues.value, revealResponse)
  } catch (error) {
    if (requestedEmployee === props.employee) toastRequestError(error, REVEAL_FAILED_MESSAGE)
  } finally {
    if (requestedEmployee === props.employee) busyFieldKey.value = ''
  }
}

function hideField(fieldKey) {
  revealedValues.value = removeRevealedValue(revealedValues.value, fieldKey)
}

watch(() => props.employee, clearRevealedValues)
onBeforeUnmount(clearRevealedValues)
</script>

<template>
  <div class="space-y-4">
    <MaskedValueField
      v-for="fieldKey in fieldKeys"
      :key="fieldKey"
      :label="getSensitiveFieldLabel(fieldKey)"
      :display-value="getSensitiveDisplayValue(employee[fieldKey], revealedValues[fieldKey])"
      :is-revealed="isRevealed(fieldKey)"
      :is-busy="busyFieldKey !== ''"
      :can-reveal="canReveal(fieldKey)"
      @reveal="revealField(fieldKey)"
      @hide="hideField(fieldKey)"
    />
    <p v-if="fieldKeys.every((fieldKey) => !canReveal(fieldKey))" class="text-xs text-ink-muted">{{ NOT_LISTED_TEXT }}</p>
  </div>
</template>
