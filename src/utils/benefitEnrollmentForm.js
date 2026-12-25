import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { toRecordId } from '@/utils/sectionForm.js'

export const ENROLLMENT_FIELD_KEYS = Object.freeze([
  'benefit_plan_id',
  'effective_date',
  'member_no',
  'dependent_ids',
  'dependent_ids.*',
])
export const END_FIELD_KEYS = Object.freeze(['end_date'])
export const MEMBER_NO_MAX_LENGTH = 50
export const DEPENDENTS_MAX = 20

const PLAN_MESSAGE = 'Choose a benefit plan.'
const DATE_MESSAGE = 'Enter a valid date.'
const MEMBER_NO_MESSAGE = 'Member number must be at most 50 characters.'
const END_BEFORE_START_MESSAGE = 'The end date must be on or after the effective date.'

export function createEnrollmentForm(todayIso) {
  return { benefit_plan_id: '', effective_date: todayIso, member_no: '', dependent_ids: [] }
}

export function toggleDependentId(enrollmentForm, dependentId) {
  const selectedIds = enrollmentForm.dependent_ids
  if (selectedIds.includes(dependentId)) {
    return { ...enrollmentForm, dependent_ids: selectedIds.filter((selectedId) => selectedId !== dependentId) }
  }
  if (selectedIds.length >= DEPENDENTS_MAX) return enrollmentForm
  return { ...enrollmentForm, dependent_ids: [...selectedIds, dependentId] }
}

export function findEnrollmentErrors(enrollmentForm) {
  const enrollmentErrors = {}
  if (toRecordId(enrollmentForm.benefit_plan_id) === null) enrollmentErrors.benefit_plan_id = [PLAN_MESSAGE]
  if (!isRealIsoDate(enrollmentForm.effective_date)) enrollmentErrors.effective_date = [DATE_MESSAGE]
  if (enrollmentForm.member_no.trim().length > MEMBER_NO_MAX_LENGTH) enrollmentErrors.member_no = [MEMBER_NO_MESSAGE]
  return enrollmentErrors
}

export function buildEnrollmentPayload(enrollmentForm) {
  return {
    benefit_plan_id: toRecordId(enrollmentForm.benefit_plan_id),
    effective_date: enrollmentForm.effective_date,
    member_no: enrollmentForm.member_no.trim() || null,
    dependent_ids: [...enrollmentForm.dependent_ids],
  }
}

export function createEndForm(todayIso) {
  return { end_date: todayIso }
}

export function findEndErrors(endForm, enrollment) {
  if (!isRealIsoDate(endForm.end_date)) return { end_date: [DATE_MESSAGE] }
  if (endForm.end_date < enrollment.effective_date) return { end_date: [END_BEFORE_START_MESSAGE] }
  return {}
}

export function buildEndPayload(endForm) {
  return { end_date: endForm.end_date }
}
