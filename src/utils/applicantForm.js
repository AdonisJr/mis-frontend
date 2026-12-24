import {
  ADDRESS_MAX_LENGTH,
  BIRTH_DATE_MESSAGE,
  CHOOSE_MESSAGE,
  CONTACT_MAX_LENGTH,
  EMAIL_MESSAGE,
  EMAIL_PATTERN,
  NAME_MAX_LENGTH,
  PERSONAL_EMAIL_MAX_LENGTH,
  REQUIRED_MESSAGE,
} from '@/utils/hrEmployeeForm.js'
import { APPLICANT_SOURCE_OPTIONS } from '@/utils/applicantDisplay.js'
import { findRequirementFileError } from '@/utils/studentRequirementForm.js'

const TEXT_KEYS = Object.freeze([
  'last_name',
  'first_name',
  'middle_name',
  'birth_date',
  'contact',
  'email',
  'address',
  'source',
])
const OPTIONAL_TEXT_KEYS = Object.freeze(TEXT_KEYS.filter((textKey) => textKey !== 'last_name' && textKey !== 'first_name'))
export const APPLICANT_FIELD_KEYS = Object.freeze([...TEXT_KEYS, 'resume'])

const TEXT_LIMITS = Object.freeze({
  last_name: NAME_MAX_LENGTH,
  first_name: NAME_MAX_LENGTH,
  middle_name: NAME_MAX_LENGTH,
  contact: CONTACT_MAX_LENGTH,
  email: PERSONAL_EMAIL_MAX_LENGTH,
  address: ADDRESS_MAX_LENGTH,
})

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

export function createApplicantForm() {
  return {
    last_name: '',
    first_name: '',
    middle_name: '',
    birth_date: '',
    contact: '',
    email: '',
    address: '',
    source: '',
    resume: null,
  }
}

export function buildFormFromApplicant(applicant) {
  if (applicant === null || typeof applicant !== 'object') return createApplicantForm()
  const applicantForm = createApplicantForm()
  for (const textKey of TEXT_KEYS) applicantForm[textKey] = applicant[textKey] ?? ''
  return applicantForm
}

function findLimitErrors(applicantForm) {
  const limitErrors = {}
  for (const [fieldKey, maxLength] of Object.entries(TEXT_LIMITS)) {
    if (toText(applicantForm[fieldKey]).length > maxLength) limitErrors[fieldKey] = [`Must be ${maxLength} characters or fewer.`]
  }
  return limitErrors
}

function findEmailError(applicantForm) {
  const emailText = toText(applicantForm.email)
  if (emailText === '' || EMAIL_PATTERN.test(emailText)) return {}
  return { email: [EMAIL_MESSAGE] }
}

function findRequiredErrors(applicantForm) {
  const requiredErrors = {}
  for (const nameKey of ['last_name', 'first_name']) {
    if (toText(applicantForm[nameKey]) === '') requiredErrors[nameKey] = [REQUIRED_MESSAGE]
  }
  return requiredErrors
}

function findChoiceErrors(applicantForm, todayIso) {
  const choiceErrors = {}
  const sourceText = toText(applicantForm.source)
  const birthDate = toText(applicantForm.birth_date)
  if (sourceText !== '' && !APPLICANT_SOURCE_OPTIONS.some((option) => option.value === sourceText)) {
    choiceErrors.source = [CHOOSE_MESSAGE]
  }
  if (birthDate !== '' && birthDate >= todayIso) choiceErrors.birth_date = [BIRTH_DATE_MESSAGE]
  return choiceErrors
}

function findResumeError(applicantForm) {
  if (applicantForm.resume === null || applicantForm.resume === undefined) return {}
  const resumeError = findRequirementFileError(applicantForm.resume)
  return resumeError === '' ? {} : { resume: [resumeError] }
}

export function findApplicantErrors(applicantForm, todayIso) {
  return {
    ...findRequiredErrors(applicantForm),
    ...findLimitErrors(applicantForm),
    ...findEmailError(applicantForm),
    ...findChoiceErrors(applicantForm, todayIso),
    ...findResumeError(applicantForm),
  }
}

export function buildApplicantPayload(applicantForm) {
  const applicantPayload = { last_name: toText(applicantForm.last_name), first_name: toText(applicantForm.first_name) }
  for (const textKey of OPTIONAL_TEXT_KEYS) applicantPayload[textKey] = toTextOrNull(applicantForm[textKey])
  applicantPayload.resume = applicantForm.resume ?? null
  return applicantPayload
}
