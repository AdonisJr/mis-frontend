import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const MASK_CHARACTER = '•'

// mirrors the backend reveal fields (Employee sensitive columns)
export const SENSITIVE_FIELDS = Object.freeze([
  Object.freeze({ key: 'tin', label: 'TIN' }),
  Object.freeze({ key: 'sss_no', label: 'SSS no.' }),
  Object.freeze({ key: 'philhealth_no', label: 'PhilHealth no.' }),
  Object.freeze({ key: 'pagibig_mid', label: 'Pag-IBIG MID' }),
  Object.freeze({ key: 'bank_account_no', label: 'Bank account no.' }),
])

export const GOVERNMENT_ID_KEYS = Object.freeze(['tin', 'sss_no', 'philhealth_no', 'pagibig_mid'])
export const BANK_ACCOUNT_KEYS = Object.freeze(['bank_account_no'])

export function isMaskedValue(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.includes(MASK_CHARACTER)
}

export function getSensitiveDisplayValue(maskedValue, revealedValue) {
  if (typeof revealedValue === 'string' && revealedValue !== '') return revealedValue
  if (typeof maskedValue === 'string' && maskedValue !== '') return maskedValue
  return NO_VALUE_LABEL
}

export function addRevealedValue(revealedValues, revealResponse) {
  return { ...revealedValues, [revealResponse.field]: revealResponse.value }
}

export function removeRevealedValue(revealedValues, fieldKey) {
  const { [fieldKey]: _removedValue, ...remainingValues } = revealedValues
  return remainingValues
}

export function getSensitiveFieldLabel(fieldKey) {
  const matchedField = SENSITIVE_FIELDS.find((sensitiveField) => sensitiveField.key === fieldKey)
  return matchedField ? matchedField.label : fieldKey
}
