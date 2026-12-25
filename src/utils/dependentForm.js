import { DEPENDENT_RELATIONSHIP_OPTIONS } from '@/utils/dependentDisplay.js'
import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { SEX_OPTIONS } from '@/utils/hrEmployeeDisplay.js'

export const DEPENDENT_FIELD_KEYS = Object.freeze([
  'last_name',
  'first_name',
  'middle_name',
  'relationship',
  'birth_date',
  'sex',
  'is_pwd',
])
export const NAME_MAX_LENGTH = 100

const LAST_NAME_MESSAGE = 'Enter a last name of at most 100 characters.'
const FIRST_NAME_MESSAGE = 'Enter a first name of at most 100 characters.'
const MIDDLE_NAME_MESSAGE = 'Middle name must be at most 100 characters.'
const RELATIONSHIP_MESSAGE = 'Choose a relationship.'
const BIRTH_DATE_MESSAGE = 'Enter a birth date on or before today.'
const SEX_MESSAGE = 'Choose a sex.'

export function createDependentForm() {
  return { last_name: '', first_name: '', middle_name: '', relationship: '', birth_date: '', sex: '', is_pwd: false }
}

export function buildFormFromDependent(dependent) {
  return {
    last_name: dependent.last_name,
    first_name: dependent.first_name,
    middle_name: dependent.middle_name ?? '',
    relationship: dependent.relationship,
    birth_date: dependent.birth_date,
    sex: dependent.sex,
    is_pwd: dependent.is_pwd === true,
  }
}

function isFilledName(nameText) {
  const trimmedName = nameText.trim()
  return trimmedName !== '' && trimmedName.length <= NAME_MAX_LENGTH
}

function hasOption(options, optionValue) {
  return options.some((option) => option.value === optionValue)
}

export function findDependentErrors(dependentForm, todayIso) {
  const dependentErrors = {}
  const isBirthDateValid = isRealIsoDate(dependentForm.birth_date) && dependentForm.birth_date <= todayIso
  if (!isFilledName(dependentForm.last_name)) dependentErrors.last_name = [LAST_NAME_MESSAGE]
  if (!isFilledName(dependentForm.first_name)) dependentErrors.first_name = [FIRST_NAME_MESSAGE]
  if (dependentForm.middle_name.trim().length > NAME_MAX_LENGTH) dependentErrors.middle_name = [MIDDLE_NAME_MESSAGE]
  if (!hasOption(DEPENDENT_RELATIONSHIP_OPTIONS, dependentForm.relationship)) dependentErrors.relationship = [RELATIONSHIP_MESSAGE]
  if (!isBirthDateValid) dependentErrors.birth_date = [BIRTH_DATE_MESSAGE]
  if (!hasOption(SEX_OPTIONS, dependentForm.sex)) dependentErrors.sex = [SEX_MESSAGE]
  return dependentErrors
}

export function buildDependentPayload(dependentForm) {
  return {
    last_name: dependentForm.last_name.trim(),
    first_name: dependentForm.first_name.trim(),
    middle_name: dependentForm.middle_name.trim() || null,
    relationship: dependentForm.relationship,
    birth_date: dependentForm.birth_date,
    sex: dependentForm.sex,
    is_pwd: dependentForm.is_pwd === true,
  }
}
