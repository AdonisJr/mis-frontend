import { OPENING_STATUS_OPTIONS } from '@/utils/jobOpeningDisplay.js'
import { APPLICANT_SOURCE_OPTIONS } from '@/utils/applicantDisplay.js'
import { CHECKLIST_STATUS_OPTIONS } from '@/utils/onboardingDisplay.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

const PAGE_PARAM = 'page'
const SEARCH_PARAM = 'search'
const SOURCE_PARAM = 'source'
const STATUS_PARAM = 'status'
const DEFAULT_CHECKLIST_STATUS = 'pending'

// applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
function readListPage(listFilters) {
  return applyPageChange({ page: FIRST_PAGE }, listFilters?.page).page
}

export function createOpeningFilters() {
  return { status: '', page: FIRST_PAGE }
}

export function buildOpeningListParams(openingFilters) {
  const listParams = { [PAGE_PARAM]: readListPage(openingFilters) }
  const statusFilter = pickOptionValue(OPENING_STATUS_OPTIONS, openingFilters?.status)
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  return listParams
}

export function createApplicantFilters() {
  return { search: '', source: '', page: FIRST_PAGE }
}

export function buildApplicantListParams(applicantFilters) {
  const listParams = { [PAGE_PARAM]: readListPage(applicantFilters) }
  const normalizedSearch = normalizeSearchText(applicantFilters?.search)
  const sourceFilter = pickOptionValue(APPLICANT_SOURCE_OPTIONS, applicantFilters?.source)
  if (normalizedSearch !== '') listParams[SEARCH_PARAM] = normalizedSearch
  if (sourceFilter !== '') listParams[SOURCE_PARAM] = sourceFilter
  return listParams
}

export function createChecklistFilters() {
  return { search: '', status: DEFAULT_CHECKLIST_STATUS, page: FIRST_PAGE }
}

export function buildChecklistListParams(checklistFilters) {
  const listParams = { [PAGE_PARAM]: readListPage(checklistFilters) }
  const normalizedSearch = normalizeSearchText(checklistFilters?.search)
  const statusFilter = pickOptionValue(CHECKLIST_STATUS_OPTIONS, checklistFilters?.status)
  if (normalizedSearch !== '') listParams[SEARCH_PARAM] = normalizedSearch
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  return listParams
}

export function applyFilterChange(listFilters, filterPatch) {
  return { ...listFilters, ...filterPatch, page: FIRST_PAGE }
}
