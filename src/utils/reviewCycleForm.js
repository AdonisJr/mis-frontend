import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { CHOOSE_MESSAGE, REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const CYCLE_NAME_MAX_LENGTH = 150
export const CYCLE_PERIOD_MAX_LENGTH = 50
export const ASSIGNMENTS_MAX = 200
const ASSIGNMENTS_MIN = 1
const DATE_MESSAGE = 'Enter a valid date.'
const DUE_BEFORE_START_MESSAGE = 'The due date cannot be before the start date.'
const ASSIGNMENTS_COUNT_MESSAGE = `Map between ${ASSIGNMENTS_MIN} and ${ASSIGNMENTS_MAX} positions.`
const KEY_SEPARATOR = '|'
export const DUPLICATE_ASSIGNMENT_MESSAGE = 'Each position and employment type can be mapped once.'

// renderable error keys; a trailing * matches every key with that prefix
export const REVIEW_CYCLE_FIELD_KEYS = Object.freeze([
  'name',
  'school_year_id',
  'period',
  'start_date',
  'due_date',
  'assignments',
  'assignments.*',
])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function buildLengthMessage(maxLength) {
  return `Must be ${maxLength} characters or fewer.`
}

function createBlankAssignment() {
  return { review_template_id: '', position_id: '', employment_type: '' }
}

export function createReviewCycleForm() {
  return {
    name: '',
    school_year_id: '',
    period: '',
    start_date: '',
    due_date: '',
    assignments: [createBlankAssignment()],
    bulk_template_id: '',
  }
}

export function buildFormFromReviewCycle(cycle) {
  if (cycle === null || typeof cycle !== 'object') return createReviewCycleForm()
  const assignments = (cycle.assignments ?? []).map((assignment) => ({
    review_template_id: toIdText(assignment.review_template?.id),
    position_id: toIdText(assignment.position?.id),
    employment_type: assignment.employment_type ?? '',
  }))
  return {
    name: cycle.name ?? '',
    school_year_id: toIdText(cycle.school_year?.id),
    period: cycle.period ?? '',
    start_date: cycle.start_date ?? '',
    due_date: cycle.due_date ?? '',
    assignments: assignments.length > 0 ? assignments : [createBlankAssignment()],
    bulk_template_id: '',
  }
}

export function addCycleAssignment(cycleForm) {
  if (cycleForm.assignments.length >= ASSIGNMENTS_MAX) return cycleForm
  return { ...cycleForm, assignments: [...cycleForm.assignments, createBlankAssignment()] }
}

export function removeCycleAssignment(cycleForm, assignmentIndex) {
  if (cycleForm.assignments.length <= ASSIGNMENTS_MIN) return cycleForm
  return { ...cycleForm, assignments: cycleForm.assignments.filter((_assignment, index) => index !== assignmentIndex) }
}

function isBlankAssignment(assignment) {
  return toText(assignment.review_template_id) === '' && toText(assignment.position_id) === ''
}

export function appendUnmappedPositions(cycleForm, positionIds) {
  const keptAssignments = cycleForm.assignments.filter((assignment) => !isBlankAssignment(assignment))
  const mappedPositionIds = new Set(keptAssignments.map((assignment) => toText(assignment.position_id)))
  const newAssignments = [...new Set(positionIds.map(toIdText))]
    .filter((positionId) => positionId !== '' && !mappedPositionIds.has(positionId))
    .map((positionId) => ({ review_template_id: cycleForm.bulk_template_id, position_id: positionId, employment_type: '' }))
  const nextAssignments = [...keptAssignments, ...newAssignments].slice(0, ASSIGNMENTS_MAX)
  return { ...cycleForm, assignments: nextAssignments.length > 0 ? nextAssignments : [createBlankAssignment()] }
}

function findAssignmentErrors(assignment, assignmentIndex) {
  const assignmentKey = `assignments.${assignmentIndex}`
  const assignmentErrors = {}
  const isKnownType = assignment.employment_type === '' || EMPLOYMENT_TYPE_OPTIONS.some((option) => option.value === assignment.employment_type)
  if (toRecordId(assignment.review_template_id) === null) assignmentErrors[`${assignmentKey}.review_template_id`] = [CHOOSE_MESSAGE]
  if (toRecordId(assignment.position_id) === null) assignmentErrors[`${assignmentKey}.position_id`] = [CHOOSE_MESSAGE]
  if (!isKnownType) assignmentErrors[`${assignmentKey}.employment_type`] = [CHOOSE_MESSAGE]
  return assignmentErrors
}

function hasDuplicateAssignment(assignments) {
  const pairKeys = assignments
    .filter((assignment) => toRecordId(assignment.position_id) !== null)
    .map((assignment) => `${toIdText(assignment.position_id)}${KEY_SEPARATOR}${assignment.employment_type}`)
  return new Set(pairKeys).size !== pairKeys.length
}

function findTextErrors(cycleForm) {
  const textErrors = {}
  const nameText = toText(cycleForm.name)
  const periodText = toText(cycleForm.period)
  if (nameText === '') textErrors.name = [REQUIRED_MESSAGE]
  if (nameText.length > CYCLE_NAME_MAX_LENGTH) textErrors.name = [buildLengthMessage(CYCLE_NAME_MAX_LENGTH)]
  if (periodText === '') textErrors.period = [REQUIRED_MESSAGE]
  if (periodText.length > CYCLE_PERIOD_MAX_LENGTH) textErrors.period = [buildLengthMessage(CYCLE_PERIOD_MAX_LENGTH)]
  if (toRecordId(cycleForm.school_year_id) === null) textErrors.school_year_id = [CHOOSE_MESSAGE]
  return textErrors
}

function findDateErrors(cycleForm) {
  const dateErrors = {}
  const isStartReal = isRealIsoDate(cycleForm.start_date)
  const isDueReal = isRealIsoDate(cycleForm.due_date)
  if (!isStartReal) dateErrors.start_date = [DATE_MESSAGE]
  if (!isDueReal) dateErrors.due_date = [DATE_MESSAGE]
  if (isStartReal && isDueReal && cycleForm.due_date < cycleForm.start_date) dateErrors.due_date = [DUE_BEFORE_START_MESSAGE]
  return dateErrors
}

export function findReviewCycleErrors(cycleForm) {
  const cycleErrors = { ...findTextErrors(cycleForm), ...findDateErrors(cycleForm) }
  const assignmentCount = cycleForm.assignments.length
  if (assignmentCount < ASSIGNMENTS_MIN || assignmentCount > ASSIGNMENTS_MAX) cycleErrors.assignments = [ASSIGNMENTS_COUNT_MESSAGE]
  const assignmentErrorList = cycleForm.assignments.map(findAssignmentErrors)
  Object.assign(cycleErrors, ...assignmentErrorList)
  if (hasDuplicateAssignment(cycleForm.assignments)) cycleErrors.assignments = [DUPLICATE_ASSIGNMENT_MESSAGE]
  return cycleErrors
}

function buildAssignmentPayload(assignment) {
  return {
    review_template_id: toRecordId(assignment.review_template_id),
    position_id: toRecordId(assignment.position_id),
    employment_type: assignment.employment_type === '' ? null : assignment.employment_type,
  }
}

export function buildReviewCyclePayload(cycleForm) {
  return {
    name: toText(cycleForm.name),
    school_year_id: toRecordId(cycleForm.school_year_id),
    period: toText(cycleForm.period),
    start_date: cycleForm.start_date,
    due_date: cycleForm.due_date,
    assignments: cycleForm.assignments.map(buildAssignmentPayload),
  }
}

const INACTIVE_SUFFIX = ' (inactive)'

// be accepts a saved row whose template went inactive, but refuses a newly chosen inactive one
export function buildTemplateOptions(templates, cycle) {
  const savedTemplateIds = new Set((cycle?.assignments ?? []).map((assignment) => String(assignment.review_template?.id)))
  return (templates ?? [])
    .filter((template) => template.is_active !== false || savedTemplateIds.has(String(template.id)))
    .map((template) => ({ value: String(template.id), label: template.name, isInactive: template.is_active === false }))
}

// a position held by an active employee stays mappable even when it was deactivated: is_used is a safe superset
export function buildPositionOptions(positions) {
  return (positions ?? [])
    .filter((position) => position.is_active === true || position.is_used === true)
    .map((position) => ({
      value: String(position.id),
      label: position.is_active === true ? position.title : `${position.title}${INACTIVE_SUFFIX}`,
    }))
}
