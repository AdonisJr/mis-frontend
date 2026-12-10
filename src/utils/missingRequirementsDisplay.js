import {
  NOT_ENROLLED_LABEL,
  WHOLE_YEAR_LABEL,
  formatEnrollmentStudentName,
} from '@/utils/enrollmentDisplay.js'
import { buildPrintItem } from '@/utils/reportDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatAdmissionType } from '@/utils/studentRequirementDisplay.js'

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const MISSING_REQUIREMENTS_COLUMNS = freezeColumns([
  { key: 'lrn', label: 'LRN' },
  { key: 'student', label: 'Student' },
  { key: 'admission_type', label: 'Admission' },
  { key: 'grade_level', label: 'Grade level' },
  { key: 'section', label: 'Section' },
  { key: 'term', label: 'Term' },
  { key: 'pending_requirements', label: 'Missing requirements' },
  { key: 'pending_count', label: 'Count' },
])

const PENDING_SEPARATOR = ', '
// column key -> the field of a built row that fills its cell
export const MISSING_REQUIREMENTS_CELL_FIELDS = Object.freeze({
  lrn: 'lrn',
  student: 'studentName',
  admission_type: 'admissionText',
  grade_level: 'gradeLevelText',
  section: 'sectionText',
  term: 'termText',
  pending_requirements: 'pendingText',
  pending_count: 'pendingCount',
})

function buildEnrollmentTexts(enrollment) {
  if (enrollment === null || typeof enrollment !== 'object') {
    return { gradeLevelText: NOT_ENROLLED_LABEL, sectionText: NOT_ENROLLED_LABEL, termText: NOT_ENROLLED_LABEL }
  }
  return {
    gradeLevelText: enrollment.grade_level?.name ?? NO_VALUE_LABEL,
    sectionText: enrollment.section?.name ?? NO_VALUE_LABEL,
    termText: enrollment.term?.label ?? WHOLE_YEAR_LABEL,
  }
}

function buildMissingRequirementRow(reportRow) {
  const pendingRequirements = Array.isArray(reportRow.pending_requirements) ? reportRow.pending_requirements : []
  return {
    key: reportRow.student?.id,
    lrn: reportRow.student?.lrn ?? NO_VALUE_LABEL,
    studentName: formatEnrollmentStudentName(reportRow.student),
    admissionText: formatAdmissionType(reportRow.student?.admission_type),
    ...buildEnrollmentTexts(reportRow.enrollment),
    pendingText: pendingRequirements.map((pendingRequirement) => pendingRequirement.name).join(PENDING_SEPARATOR),
    pendingCount: reportRow.pending_count,
  }
}

export function buildMissingRequirementRows(missingRequirements) {
  const reportRows = missingRequirements?.rows
  if (!Array.isArray(reportRows)) return []
  return reportRows.map(buildMissingRequirementRow)
}

export function buildMissingRequirementsSummary(rows) {
  const rowCount = Array.isArray(rows) ? rows.length : 0
  return `${rowCount} ${rowCount === 1 ? 'student' : 'students'} with missing requirements`
}

// filterLabels = { schoolYear, term, gradeLevel, section, requirementType } (blank -> "All")
export function buildPrintItemsFromLabels(filterLabels) {
  return [
    buildPrintItem('School year', filterLabels?.schoolYear),
    buildPrintItem('Term', filterLabels?.term),
    buildPrintItem('Grade level', filterLabels?.gradeLevel),
    buildPrintItem('Section', filterLabels?.section),
    buildPrintItem('Requirement', filterLabels?.requirementType),
  ]
}
