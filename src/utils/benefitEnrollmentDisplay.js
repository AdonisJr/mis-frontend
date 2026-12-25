import { formatPlanLabel } from '@/utils/benefitPlanDisplay.js'
import { buildShareTexts } from '@/utils/benefitPremiumDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatDependentName, getRelationshipLabel } from '@/utils/dependentDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be BenefitEnrollment::STATUSES
export const ENROLLMENT_STATUS_OPTIONS = freezeEntries([
  { value: 'active', label: 'Active' },
  { value: 'ended', label: 'Ended' },
])

const SHARE_COLUMNS = [
  { key: 'member_no', label: 'Member no.' },
  { key: 'dates', label: 'Dates' },
  { key: 'dependents', label: 'Dependents' },
  { key: 'premium', label: 'Monthly premium' },
  { key: 'employee_share', label: 'Employee share' },
  { key: 'employer_share', label: 'Employer share' },
  { key: 'status', label: 'Status' },
]
export const EMPLOYEE_ENROLLMENT_COLUMNS = freezeEntries([{ key: 'plan', label: 'Plan' }, ...SHARE_COLUMNS])
export const PLAN_ENROLLMENT_COLUMNS = freezeEntries([{ key: 'employee', label: 'Employee' }, ...SHARE_COLUMNS])

const STATUS_ACTIVE = 'active'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const DEPENDENT_SEPARATOR = '; '
const NO_DEPENDENTS_TEXT = 'None'
export const BENEFITS_TAB_QUERY = Object.freeze({ tab: 'benefits' })

export function getEnrollmentStatusChip(status) {
  const matchedOption = ENROLLMENT_STATUS_OPTIONS.find((option) => option.value === status)
  const colorClass = status === STATUS_ACTIVE ? SUCCESS_CHIP_CLASS : NEUTRAL_CHIP_CLASS
  return { label: matchedOption?.label ?? String(status), colorClass }
}

export function formatCoveredDependents(coveredDependents) {
  if (!Array.isArray(coveredDependents) || coveredDependents.length === 0) return NO_DEPENDENTS_TEXT
  return coveredDependents
    .map((dependent) => `${formatDependentName(dependent)} (${getRelationshipLabel(dependent.relationship)})`)
    .join(DEPENDENT_SEPARATOR)
}

function formatEnrollmentDates(enrollment) {
  const startText = formatDisplayDate(enrollment.effective_date)
  if (!enrollment.end_date) return `From ${startText}`
  return `${startText} – ${formatDisplayDate(enrollment.end_date)}`
}

function buildEnrollmentRow(enrollment) {
  const shareTexts = buildShareTexts(enrollment)
  return {
    id: enrollment.id,
    member_no: enrollment.member_no || NO_VALUE_LABEL,
    dates: formatEnrollmentDates(enrollment),
    dependents: formatCoveredDependents(enrollment.covered_dependents),
    premium: shareTexts.monthlyPremiumText,
    employee_share: shareTexts.employeeShareText,
    employer_share: shareTexts.employerShareText,
    status: getEnrollmentStatusChip(enrollment.status),
    canEnd: enrollment.status === STATUS_ACTIVE,
    record: enrollment,
  }
}

export function buildEmployeeEnrollmentRows(enrollments) {
  if (!Array.isArray(enrollments)) return []
  return enrollments.map((enrollment) => ({
    ...buildEnrollmentRow(enrollment),
    plan: formatPlanLabel(enrollment.benefit_plan),
  }))
}

export function buildPlanEnrollmentRows(enrollments) {
  if (!Array.isArray(enrollments)) return []
  return enrollments.map((enrollment) => ({
    ...buildEnrollmentRow(enrollment),
    employee: formatEmployeeName(enrollment.employee),
    employeeNo: enrollment.employee?.employee_no ?? '',
    to: {
      name: EMPLOYEE_DETAIL_ROUTE_NAME,
      params: { employeeId: String(enrollment.employee?.id) },
      query: BENEFITS_TAB_QUERY,
    },
  }))
}

export function buildEnrollmentDeleteMessage(enrollment) {
  if (!enrollment) return ''
  return `Delete the ${formatPlanLabel(enrollment.benefit_plan)} enrollment? Use this only for an enrollment made by mistake; one already in an approved payroll run must be ended instead.`
}
