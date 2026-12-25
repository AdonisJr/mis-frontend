import { CHOOSE_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const OPENING_TEXT_MAX_LENGTH = 5000
export const SLOTS_MIN = 1
export const SLOTS_MAX = 999
export const SLOTS_MESSAGE = 'Enter a whole number of slots from 1 to 999.'
const TEXT_TOO_LONG_MESSAGE = `Must be ${OPENING_TEXT_MAX_LENGTH} characters or fewer.`
const WHOLE_NUMBER_PATTERN = /^\d+$/

export const JOB_OPENING_FIELD_KEYS = Object.freeze([
  'position_id',
  'department_id',
  'slots',
  'employment_type',
  'description',
  'qualifications',
  'requires_demo_teaching',
])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

export function createJobOpeningForm() {
  return {
    position_id: '',
    department_id: '',
    slots: '1',
    employment_type: '',
    description: '',
    qualifications: '',
    requires_demo_teaching: false,
  }
}

export function buildFormFromJobOpening(opening) {
  if (opening === null || typeof opening !== 'object') return createJobOpeningForm()
  return {
    position_id: toIdText(opening.position?.id),
    department_id: toIdText(opening.department?.id),
    slots: String(opening.slots ?? ''),
    employment_type: opening.employment_type ?? '',
    description: opening.description ?? '',
    qualifications: opening.qualifications ?? '',
    requires_demo_teaching: opening.requires_demo_teaching === true,
  }
}

function isSlotsValid(slotsValue) {
  const slotsText = toText(slotsValue)
  if (!WHOLE_NUMBER_PATTERN.test(slotsText)) return false
  return Number(slotsText) >= SLOTS_MIN && Number(slotsText) <= SLOTS_MAX
}

function findTextErrors(openingForm) {
  const textErrors = {}
  for (const textKey of ['description', 'qualifications']) {
    if (toText(openingForm[textKey]).length > OPENING_TEXT_MAX_LENGTH) textErrors[textKey] = [TEXT_TOO_LONG_MESSAGE]
  }
  return textErrors
}

export function findJobOpeningErrors(openingForm) {
  const openingErrors = findTextErrors(openingForm)
  const isKnownType = EMPLOYMENT_TYPE_OPTIONS.some((option) => option.value === openingForm.employment_type)
  if (toRecordId(openingForm.position_id) === null) openingErrors.position_id = [CHOOSE_MESSAGE]
  if (!isSlotsValid(openingForm.slots)) openingErrors.slots = [SLOTS_MESSAGE]
  if (!isKnownType) openingErrors.employment_type = [CHOOSE_MESSAGE]
  return openingErrors
}

export function buildJobOpeningPayload(openingForm) {
  return {
    position_id: toRecordId(openingForm.position_id),
    department_id: toRecordId(openingForm.department_id),
    slots: Number(toText(openingForm.slots)),
    employment_type: openingForm.employment_type,
    description: toTextOrNull(openingForm.description),
    qualifications: toTextOrNull(openingForm.qualifications),
    requires_demo_teaching: openingForm.requires_demo_teaching === true,
  }
}
