import { CLAIM_STATUS_CANCELLED, CLAIM_STATUS_DRAFT, CLAIM_STATUS_SETTLED, CLAIM_STATUS_SUBMITTED } from '@/utils/governmentClaimDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

export const GOVERNMENT_CLAIM_STATUS_OPTIONS = Object.freeze(
  [
    { value: CLAIM_STATUS_DRAFT, label: 'Draft' },
    { value: CLAIM_STATUS_SUBMITTED, label: 'Submitted' },
    { value: CLAIM_STATUS_SETTLED, label: 'Settled' },
    { value: CLAIM_STATUS_CANCELLED, label: 'Cancelled' },
  ].map((statusOption) => Object.freeze(statusOption)),
)

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

export function createGovernmentClaimFilters() {
  return { schoolYearId: '', programId: '', status: '', page: FIRST_PAGE }
}

export function buildGovernmentClaimListParams(claimFilters) {
  const claimListParams = { page: isValidPage(claimFilters.page) ? claimFilters.page : FIRST_PAGE }
  const schoolYearId = toRecordId(claimFilters.schoolYearId)
  const programId = toRecordId(claimFilters.programId)
  const statusFilter = pickOptionValue(GOVERNMENT_CLAIM_STATUS_OPTIONS, claimFilters.status)
  if (schoolYearId !== null) claimListParams.school_year_id = schoolYearId
  if (programId !== null) claimListParams.discount_type_id = programId
  if (statusFilter !== '') claimListParams.status = statusFilter
  return claimListParams
}

export function applyClaimSchoolYearChange(claimFilters, nextSchoolYearId) {
  return { ...claimFilters, schoolYearId: String(nextSchoolYearId ?? ''), page: FIRST_PAGE }
}

export function applyClaimProgramChange(claimFilters, nextProgramId) {
  return { ...claimFilters, programId: String(nextProgramId ?? ''), page: FIRST_PAGE }
}

export function applyClaimStatusChange(claimFilters, nextStatus) {
  return { ...claimFilters, status: String(nextStatus ?? ''), page: FIRST_PAGE }
}
