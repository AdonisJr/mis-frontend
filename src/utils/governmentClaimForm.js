import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { findBusinessDateError, DATE_INVALID_MESSAGE } from '@/utils/closeoutForm.js'
import { sumCents, toCents, formatPeso } from '@/utils/moneyDisplay.js'
import { PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/paymentForm.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const CLAIM_REFERENCE_MAX_LENGTH = PAYMENT_REFERENCE_MAX_LENGTH
export const CLAIM_REMARKS_MAX_LENGTH = 500
export const CLAIM_STUDENTS_MAX = 1000
export const LINE_REASON_MAX_LENGTH = 500

export const SCHOOL_YEAR_REQUIRED_MESSAGE = 'Choose a school year.'
export const PROGRAM_REQUIRED_MESSAGE = 'Choose a program.'
export const CLAIM_DATE_FUTURE_MESSAGE = 'The claim date cannot be in the future.'
export const CLAIM_REFERENCE_LENGTH_MESSAGE = `Reference no. must be at most ${CLAIM_REFERENCE_MAX_LENGTH} characters.`
export const CLAIM_REMARKS_LENGTH_MESSAGE = `Remarks must be at most ${CLAIM_REMARKS_MAX_LENGTH} characters.`
export const PICK_AT_LEAST_ONE_STUDENT_MESSAGE = 'Pick at least one student.'
export const PICK_AT_MOST_STUDENTS_MESSAGE = 'Pick at most 1,000 students per claim.'
export const LINE_REASON_REQUIRED_MESSAGE = 'Enter the reason.'
export const LINE_REASON_LENGTH_MESSAGE = `The reason must be at most ${LINE_REASON_MAX_LENGTH} characters.`

const STUDENT_IDS_FIELD = 'student_ids'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toNullableText(fieldValue) {
  const trimmedText = toTrimmedText(fieldValue)
  return trimmedText === '' ? null : trimmedText
}

export function createGovernmentClaimForm(todayIso, defaultSchoolYearId) {
  return {
    schoolYearId: toIdText(defaultSchoolYearId),
    programId: '',
    claimDate: todayIso,
    referenceNo: '',
    remarks: '',
    selectedStudentIds: [],
  }
}

export function listEligibleStudentIds(eligibleStudents) {
  if (!Array.isArray(eligibleStudents)) return []
  return eligibleStudents.map((eligibleStudent) => eligibleStudent.student.id)
}

export function toggleStudentSelection(selectedStudentIds, studentId) {
  if (selectedStudentIds.includes(studentId)) {
    return selectedStudentIds.filter((selectedId) => selectedId !== studentId)
  }
  return [...selectedStudentIds, studentId]
}

export function toggleAllStudents(eligibleStudents, isSelectingAll) {
  return isSelectingAll ? listEligibleStudentIds(eligibleStudents) : []
}

export function buildEligibleRows(eligibleStudents, selectedStudentIds) {
  if (!Array.isArray(eligibleStudents)) return []
  return eligibleStudents.map((eligibleStudent) => ({
    key: eligibleStudent.student.id,
    studentId: eligibleStudent.student.id,
    studentName: formatEnrollmentStudentName(eligibleStudent.student),
    lrn: eligibleStudent.student.lrn ?? '',
    amountText: formatPeso(eligibleStudent.government_amount),
    referenceText: eligibleStudent.reference_no || NO_VALUE_LABEL,
    isSelected: selectedStudentIds.includes(eligibleStudent.student.id),
  }))
}

export function computeSelectedTotalCents(eligibleStudents, selectedStudentIds) {
  if (!Array.isArray(eligibleStudents)) return 0
  const selectedCents = eligibleStudents
    .filter((eligibleStudent) => selectedStudentIds.includes(eligibleStudent.student.id))
    .map((eligibleStudent) => toCents(eligibleStudent.government_amount) ?? 0)
  return sumCents(selectedCents) ?? 0
}

function toEligibleShape(claimLine) {
  return {
    student: claimLine.student,
    assessment_id: claimLine.current_assessment_id,
    government_amount: claimLine.claimed_amount,
    reference_no: claimLine.reference_no,
  }
}

export function mergeEditableStudents(claim, eligibleStudents) {
  const claimedStudents = (claim?.lines ?? []).map(toEligibleShape)
  const claimedIds = claimedStudents.map((claimedStudent) => claimedStudent.student.id)
  const unclaimedStudents = (eligibleStudents ?? []).filter(
    (eligibleStudent) => !claimedIds.includes(eligibleStudent.student.id),
  )
  return [...claimedStudents, ...unclaimedStudents]
}

function findClaimDateError(dateText, todayIso) {
  const dateError = findBusinessDateError(dateText, todayIso)
  if (dateError === '') return ''
  return dateError === DATE_INVALID_MESSAGE ? DATE_INVALID_MESSAGE : CLAIM_DATE_FUTURE_MESSAGE
}

function findStudentCountError(selectedStudentIds) {
  if (selectedStudentIds.length === 0) return PICK_AT_LEAST_ONE_STUDENT_MESSAGE
  return selectedStudentIds.length > CLAIM_STUDENTS_MAX ? PICK_AT_MOST_STUDENTS_MESSAGE : ''
}

function toFieldErrors(fieldMessages) {
  return Object.fromEntries(
    Object.entries(fieldMessages)
      .filter(([, fieldMessage]) => fieldMessage !== '')
      .map(([fieldKey, fieldMessage]) => [fieldKey, [fieldMessage]]),
  )
}

export function findStudentSelectionErrors(selectedStudentIds) {
  return toFieldErrors({ [STUDENT_IDS_FIELD]: findStudentCountError(selectedStudentIds) })
}

export function findClaimFormErrors(claimForm, todayIso) {
  const fieldMessages = {
    school_year_id: toRecordId(claimForm?.schoolYearId) === null ? SCHOOL_YEAR_REQUIRED_MESSAGE : '',
    discount_type_id: toRecordId(claimForm?.programId) === null ? PROGRAM_REQUIRED_MESSAGE : '',
    claim_date: findClaimDateError(claimForm?.claimDate, todayIso),
    reference_no: toTrimmedText(claimForm?.referenceNo).length > CLAIM_REFERENCE_MAX_LENGTH ? CLAIM_REFERENCE_LENGTH_MESSAGE : '',
    remarks: toTrimmedText(claimForm?.remarks).length > CLAIM_REMARKS_MAX_LENGTH ? CLAIM_REMARKS_LENGTH_MESSAGE : '',
    [STUDENT_IDS_FIELD]: findStudentCountError(claimForm?.selectedStudentIds ?? []),
  }
  return toFieldErrors(fieldMessages)
}

export function buildClaimPayload(claimForm) {
  return {
    school_year_id: toRecordId(claimForm.schoolYearId),
    discount_type_id: toRecordId(claimForm.programId),
    claim_date: claimForm.claimDate,
    reference_no: toNullableText(claimForm.referenceNo),
    remarks: toNullableText(claimForm.remarks),
    student_ids: claimForm.selectedStudentIds.map(Number),
  }
}

export function buildClaimLinesPayload(claimForm) {
  return { student_ids: claimForm.selectedStudentIds.map(Number) }
}

export function findLineReasonError(reasonText) {
  const trimmedReason = toTrimmedText(reasonText)
  if (trimmedReason === '') return LINE_REASON_REQUIRED_MESSAGE
  return trimmedReason.length > LINE_REASON_MAX_LENGTH ? LINE_REASON_LENGTH_MESSAGE : ''
}
