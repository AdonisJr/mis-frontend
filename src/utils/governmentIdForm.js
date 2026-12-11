import { SENSITIVE_FIELDS, getSensitiveFieldLabel, isMaskedValue } from '@/utils/sensitiveFieldDisplay.js'

const SEPARATOR_PATTERN = /[-\s]/g
const DIGITS_PATTERN = /^\d+$/

// mirrors the backend digit counts for each government number
export const ID_DIGIT_LENGTHS = Object.freeze({
  tin: Object.freeze([9, 12]),
  sss_no: Object.freeze([10]),
  philhealth_no: Object.freeze([12]),
  pagibig_mid: Object.freeze([12]),
})
export const BANK_ACCOUNT_MIN_DIGITS = 6
export const BANK_ACCOUNT_MAX_DIGITS = 20
export const BANK_ACCOUNT_KEY = 'bank_account_no'
export const MASKED_VALUE_MESSAGE = 'Type the full number, not the masked value.'

export function stripIdSeparators(idText) {
  if (typeof idText !== 'string') return ''
  return idText.replace(SEPARATOR_PATTERN, '')
}

function buildLengthMessage(fieldKey) {
  const label = getSensitiveFieldLabel(fieldKey)
  if (fieldKey === BANK_ACCOUNT_KEY) {
    return `${label} must be ${BANK_ACCOUNT_MIN_DIGITS} to ${BANK_ACCOUNT_MAX_DIGITS} digits.`
  }
  return `${label} must be ${ID_DIGIT_LENGTHS[fieldKey].join(' or ')} digits.`
}

function isValidLength(fieldKey, digitCount) {
  if (fieldKey === BANK_ACCOUNT_KEY) {
    return digitCount >= BANK_ACCOUNT_MIN_DIGITS && digitCount <= BANK_ACCOUNT_MAX_DIGITS
  }
  return ID_DIGIT_LENGTHS[fieldKey].includes(digitCount)
}

export function findSensitiveFieldError(fieldKey, fieldText) {
  const typedText = typeof fieldText === 'string' ? fieldText.trim() : ''
  if (typedText === '') return ''
  if (isMaskedValue(typedText)) return MASKED_VALUE_MESSAGE
  const digitText = stripIdSeparators(typedText)
  const isDigitsOnly = DIGITS_PATTERN.test(digitText)
  if (!isDigitsOnly || !isValidLength(fieldKey, digitText.length)) return buildLengthMessage(fieldKey)
  return ''
}

export function buildSensitivePayload(formValues) {
  const sensitivePayload = {}
  for (const sensitiveField of SENSITIVE_FIELDS) {
    const typedText = formValues?.[sensitiveField.key]
    if (typeof typedText !== 'string' || typedText.trim() === '') continue
    sensitivePayload[sensitiveField.key] = stripIdSeparators(typedText)
  }
  return sensitivePayload
}
