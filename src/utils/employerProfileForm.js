import { stripIdSeparators } from '@/utils/governmentIdForm.js'

// mirrors be UpdateEmployerProfileRequest messages
export const TIN_MESSAGE = 'The TIN must have 9 digits.'
export const BRANCH_CODE_MESSAGE = 'The branch code must have 3 or 5 digits.'
export const RDO_CODE_MESSAGE = 'The RDO code must be 2 or 3 digits with an optional letter.'
export const SSS_EMPLOYER_NO_MESSAGE = 'The SSS employer number must have 10 digits.'
export const PHILHEALTH_PEN_MESSAGE = 'The PhilHealth employer number must have 12 digits.'
export const PAGIBIG_EMPLOYER_ID_MESSAGE = 'The Pag-IBIG employer ID must have 12 digits.'
export const ZIP_CODE_MESSAGE = 'The ZIP code must have 4 digits.'

function freezeFields(fields) {
  return Object.freeze(fields.map((field) => Object.freeze(field)))
}

// mirrors the be employer profile fields: every field is required except zip_code
export const EMPLOYER_PROFILE_FIELDS = freezeFields([
  { key: 'registered_name', label: 'Registered name', maxLength: 150, isRequired: true },
  { key: 'address', label: 'Registered address', maxLength: 255, isRequired: true },
  { key: 'zip_code', label: 'ZIP code', maxLength: 4, isRequired: false, isNumber: true, pattern: /^\d{4}$/, patternMessage: ZIP_CODE_MESSAGE },
  { key: 'tin', label: 'TIN', maxLength: 15, isRequired: true, isNumber: true, pattern: /^\d{9}$/, patternMessage: TIN_MESSAGE },
  {
    key: 'branch_code',
    label: 'Branch code',
    maxLength: 7,
    isRequired: true,
    isNumber: true,
    pattern: /^(\d{3}|\d{5})$/,
    patternMessage: BRANCH_CODE_MESSAGE,
  },
  { key: 'rdo_code', label: 'RDO code', maxLength: 4, isRequired: true, pattern: /^\d{2,3}[A-Za-z]?$/, patternMessage: RDO_CODE_MESSAGE },
  {
    key: 'sss_employer_no',
    label: 'SSS employer no.',
    maxLength: 14,
    isRequired: true,
    isNumber: true,
    pattern: /^\d{10}$/,
    patternMessage: SSS_EMPLOYER_NO_MESSAGE,
  },
  {
    key: 'philhealth_pen',
    label: 'PhilHealth PEN',
    maxLength: 16,
    isRequired: true,
    isNumber: true,
    pattern: /^\d{12}$/,
    patternMessage: PHILHEALTH_PEN_MESSAGE,
  },
  {
    key: 'pagibig_employer_id',
    label: 'Pag-IBIG employer ID',
    maxLength: 16,
    isRequired: true,
    isNumber: true,
    pattern: /^\d{12}$/,
    patternMessage: PAGIBIG_EMPLOYER_ID_MESSAGE,
  },
  { key: 'signatory_name', label: 'Signatory name', maxLength: 150, isRequired: true },
  { key: 'signatory_title', label: 'Signatory title', maxLength: 100, isRequired: true },
])

const TRAILING_PERIOD_PATTERN = /\.$/
const TEXT_LIMIT_KEYS = Object.freeze(['registered_name', 'address', 'signatory_name', 'signatory_title'])

function toFieldText(fieldValue) {
  return typeof fieldValue === 'string' ? fieldValue : ''
}

function normalizeFieldText(field, fieldText) {
  const trimmedText = toFieldText(fieldText).trim()
  return field.isNumber === true ? stripIdSeparators(trimmedText) : trimmedText
}

export function createEmployerProfileForm(employerProfile) {
  const profileForm = {}
  for (const field of EMPLOYER_PROFILE_FIELDS) profileForm[field.key] = toFieldText(employerProfile?.[field.key])
  return profileForm
}

function findFieldError(field, profileForm) {
  const fieldText = normalizeFieldText(field, profileForm?.[field.key])
  if (fieldText === '') return field.isRequired ? `Enter the ${field.label.toLowerCase().replace(TRAILING_PERIOD_PATTERN, '')}.` : ''
  if (TEXT_LIMIT_KEYS.includes(field.key) && fieldText.length > field.maxLength) {
    return `${field.label} must be at most ${field.maxLength} characters.`
  }
  return field.pattern !== undefined && !field.pattern.test(fieldText) ? field.patternMessage : ''
}

export function findEmployerProfileErrors(profileForm) {
  const profileErrors = {}
  for (const field of EMPLOYER_PROFILE_FIELDS) {
    const errorMessage = findFieldError(field, profileForm)
    if (errorMessage !== '') profileErrors[field.key] = [errorMessage]
  }
  return profileErrors
}

export function buildEmployerProfilePayload(profileForm) {
  const profilePayload = {}
  for (const field of EMPLOYER_PROFILE_FIELDS) profilePayload[field.key] = normalizeFieldText(field, profileForm?.[field.key])
  if (profilePayload.zip_code === '') profilePayload.zip_code = null
  return profilePayload
}
