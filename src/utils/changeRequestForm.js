import {
  ADDRESS_MAX_LENGTH,
  CONTACT_MAX_LENGTH,
  EMAIL_MESSAGE,
  EMAIL_PATTERN,
  EMERGENCY_NAME_MAX_LENGTH,
  EMERGENCY_NUMBER_MAX_LENGTH,
  EMERGENCY_RELATIONSHIP_MAX_LENGTH,
  PERSONAL_EMAIL_MAX_LENGTH,
} from '@/utils/hrEmployeeForm.js'

export const REASON_MAX_LENGTH = 500
export const REASON_TOO_LONG_MESSAGE = `Reason must be ${REASON_MAX_LENGTH} characters or fewer.`
export const UNCHANGED_MESSAGE = 'The requested values match your current record.'
export const REQUESTED_VALUES_KEY = 'requested_values'

// mirrors be EmployeeChangeRequest::CHANGEABLE_FIELDS
export const CHANGE_REQUEST_FIELDS = Object.freeze([
  'address',
  'contact',
  'personal_email',
  'emergency_contact_name',
  'emergency_contact_relationship',
  'emergency_contact_number',
])

const FIELD_LIMITS = Object.freeze({
  address: { label: 'Address', maxLength: ADDRESS_MAX_LENGTH },
  contact: { label: 'Contact', maxLength: CONTACT_MAX_LENGTH },
  personal_email: { label: 'Personal email', maxLength: PERSONAL_EMAIL_MAX_LENGTH },
  emergency_contact_name: { label: 'Emergency contact', maxLength: EMERGENCY_NAME_MAX_LENGTH },
  emergency_contact_relationship: { label: 'Emergency relationship', maxLength: EMERGENCY_RELATIONSHIP_MAX_LENGTH },
  emergency_contact_number: { label: 'Emergency number', maxLength: EMERGENCY_NUMBER_MAX_LENGTH },
})
const NESTED_KEY_PREFIX = `${REQUESTED_VALUES_KEY}.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function buildLimitMessage(fieldKey) {
  const { label, maxLength } = FIELD_LIMITS[fieldKey]
  return `${label} must be ${maxLength} characters or fewer.`
}

export function createChangeRequestForm(profile) {
  const changeForm = { reason: '' }
  for (const fieldKey of CHANGE_REQUEST_FIELDS) changeForm[fieldKey] = profile?.[fieldKey] ?? ''
  return changeForm
}

function listChangedFields(changeForm, profile) {
  return CHANGE_REQUEST_FIELDS.filter((fieldKey) => toText(changeForm?.[fieldKey]) !== toText(profile?.[fieldKey]))
}

function findFieldErrors(changeForm) {
  const fieldErrors = {}
  for (const fieldKey of CHANGE_REQUEST_FIELDS) {
    if (toText(changeForm?.[fieldKey]).length > FIELD_LIMITS[fieldKey].maxLength) fieldErrors[fieldKey] = [buildLimitMessage(fieldKey)]
  }
  const emailText = toText(changeForm?.personal_email)
  if (fieldErrors.personal_email === undefined && emailText !== '' && !EMAIL_PATTERN.test(emailText)) {
    fieldErrors.personal_email = [EMAIL_MESSAGE]
  }
  if (toText(changeForm?.reason).length > REASON_MAX_LENGTH) fieldErrors.reason = [REASON_TOO_LONG_MESSAGE]
  return fieldErrors
}

export function findChangeRequestFormErrors(changeForm, profile) {
  const formErrors = findFieldErrors(changeForm)
  if (Object.keys(formErrors).length > 0) return formErrors
  if (listChangedFields(changeForm, profile).length === 0) return { [REQUESTED_VALUES_KEY]: [UNCHANGED_MESSAGE] }
  return formErrors
}

export function buildChangeRequestPayload(changeForm, profile) {
  const requestedValues = {}
  for (const fieldKey of listChangedFields(changeForm, profile)) {
    const fieldText = toText(changeForm[fieldKey])
    requestedValues[fieldKey] = fieldText === '' ? null : fieldText
  }
  const reasonText = toText(changeForm?.reason)
  return { requested_values: requestedValues, reason: reasonText === '' ? null : reasonText }
}

export function mapChangeRequestErrors(validationErrors) {
  const mappedErrors = {}
  if (validationErrors === null || typeof validationErrors !== 'object') return mappedErrors
  for (const [errorKey, messages] of Object.entries(validationErrors)) {
    const fieldKey = errorKey.startsWith(NESTED_KEY_PREFIX) ? errorKey.slice(NESTED_KEY_PREFIX.length) : errorKey
    mappedErrors[fieldKey] = messages
  }
  return mappedErrors
}
