import { CYCLE_STATUS_OPTIONS } from '@/utils/reviewCycleDisplay.js'
import { REVIEW_STATUS_OPTIONS } from '@/utils/performanceReviewDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE, applyPageChange } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

const PAGE_PARAM = 'page'
const SCHOOL_YEAR_PARAM = 'school_year_id'
const STATUS_PARAM = 'status'
const CYCLE_PARAM = 'review_cycle_id'
const DEPARTMENT_PARAM = 'department_id'
const NEEDS_REVIEWER_PARAM = 'needs_reviewer'
// Laravel's boolean rule refuses the string "true", so the checkbox is sent as 1
const NEEDS_REVIEWER_VALUE = 1

// applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
function readListPage(listFilters) {
  return applyPageChange({ page: FIRST_PAGE }, listFilters?.page).page
}

export function createCycleFilters() {
  return { school_year_id: '', status: '', page: FIRST_PAGE }
}

export function buildCycleListParams(cycleFilters) {
  const listParams = { [PAGE_PARAM]: readListPage(cycleFilters) }
  const schoolYearId = toRecordId(cycleFilters?.school_year_id)
  const statusFilter = pickOptionValue(CYCLE_STATUS_OPTIONS, cycleFilters?.status)
  if (schoolYearId !== null) listParams[SCHOOL_YEAR_PARAM] = schoolYearId
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  return listParams
}

export function createCycleReviewFilters() {
  return { department_id: '', status: '', needs_reviewer: false, page: FIRST_PAGE }
}

export function buildCycleReviewListParams(reviewFilters, cycleId) {
  const listParams = { [CYCLE_PARAM]: cycleId, [PAGE_PARAM]: readListPage(reviewFilters) }
  const departmentId = toRecordId(reviewFilters?.department_id)
  const statusFilter = pickOptionValue(REVIEW_STATUS_OPTIONS, reviewFilters?.status)
  if (departmentId !== null) listParams[DEPARTMENT_PARAM] = departmentId
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  if (reviewFilters?.needs_reviewer === true) listParams[NEEDS_REVIEWER_PARAM] = NEEDS_REVIEWER_VALUE
  return listParams
}

export function createQueueFilters() {
  return { status: '', page: FIRST_PAGE }
}

export function buildQueueListParams(queueFilters) {
  const listParams = { [PAGE_PARAM]: readListPage(queueFilters) }
  const statusFilter = pickOptionValue(REVIEW_STATUS_OPTIONS, queueFilters?.status)
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  return listParams
}
